<?php
// Registracija: tėvai (su vaikais) arba pats narys (14+ savarankiškai, jaunesni - su tėvų sutikimu)
require __DIR__ . '/app/bootstrap.php';

if (current_account()) {
    redirect('paskyra.php');
}
if (!reg_on('join')) {   // Nustatymai → Registracija: naujų paskyrų kūrimas išjungtas
    page_start(t('Registracija'), ['narrow' => true]);
    echo '<div class="panel card"><h1>' . te('Registracija') . '</h1><p class="muted">' . te('Naujų paskyrų registracija šiuo metu išjungta. Jei norite treniruotis - parašykite info@karateka.lt.') . '</p></div>';
    page_end();
    exit;
}

const MAX_KIDS = 6;

$type = get('tipas') ?: post('tipas');
$errors = [];
$v = $_POST;   // formos reikšmės, kad nereikėtų vesti iš naujo

function check_person(string $first, string $last, string $label, array &$errors): void
{
    if ($first === '' || $last === '') {
        $errors[] = t('{who}: įveskite vardą ir pavardę.', ['who' => $label]);
    } elseif (mb_strlen($first) > 80 || mb_strlen($last) > 80) {
        $errors[] = t('{who}: vardas arba pavardė per ilgi.', ['who' => $label]);
    }
}

function check_password(array &$errors): string
{
    $pw = (string) ($_POST['password'] ?? '');
    if (mb_strlen($pw) < MIN_PASSWORD) {
        $errors[] = (t('Slaptažodis turi būti bent') . ' ') . MIN_PASSWORD . (' ' . t('simbolių.'));
    } elseif ($pw !== ($_POST['password2'] ?? '')) {
        $errors[] = t('Slaptažodžiai nesutampa.');
    }
    return $pw;
}

if (is_post() && in_array($type, ['tevai', 'pats'], true)) {
    csrf_check();

    // Botų spąstai: paslėptas laukas, kurį pildo tik robotai
    if (post('website') !== '') {
        redirect('registracija.php?ok=1');
    }

    $email = normalize_email(post('email'));
    $first = post('first_name');
    $last = post('last_name');
    $phone = post('phone');

    check_person($first, $last, $type === 'tevai' ? t('Tėvai') : t('Narys'), $errors);
    if (!valid_email($email)) {
        $errors[] = t('Įveskite teisingą el. paštą.');
    } elseif (q_value('SELECT 1 FROM accounts WHERE email = ?', [$email])) {
        $errors[] = t('Šis el. paštas jau registruotas. Prisijunkite arba atkurkite slaptažodį.');
        $haveAccount = true;
    }
    $password = check_password($errors);
    if (empty($_POST['data_consent'])) {
        $errors[] = t('Pažymėkite, kad susipažinote su privatumo politika.');
    }

    if ($type === 'tevai') {
        if ($phone === '') {
            $errors[] = t('Įveskite telefono numerį.');
        }
        $kids = [];
        foreach (array_slice((array) ($_POST['kids'] ?? []), 0, MAX_KIDS) as $i => $k) {
            $bd = date_from_input(((array) $k)['birth_date'] ?? '');
            $k = array_map(function ($x) { return is_string($x) ? trim($x) : ''; }, (array) $k);
            $k['birth_date'] = $bd;
            if (($k['first_name'] ?? '') === '' && ($k['last_name'] ?? '') === '' && ($k['birth_date'] ?? '') === '') {
                continue;   // tuščias blokas
            }
            $n = count($kids) + 1;
            $kidLabel = t('Vaikas nr. {n}', ['n' => $n]);
            check_person($k['first_name'] ?? '', $k['last_name'] ?? '', $kidLabel, $errors);
            if (!valid_birth_date($k['birth_date'] ?? '')) {
                $errors[] = t('{who}: įveskite gimimo datą.', ['who' => $kidLabel]);
            }
            if (!in_array($k['photo_consent'] ?? '', ['0', '1'], true)) {
                $errors[] = t('{who}: pasirinkite, ar sutinkate dėl nuotraukų.', ['who' => $kidLabel]);
            }
            $kids[] = $k;
        }
        if (!$kids) {
            $errors[] = t('Pridėkite bent vieną vaiką.');
        }
    } else {
        $birth = date_from_input($_POST['birth_date'] ?? '');
        $parentEmail = normalize_email(post('parent_email'));
        $under14 = valid_birth_date($birth) && age_on($birth) < CONSENT_AGE;
        if (!valid_birth_date($birth)) {
            $errors[] = t('Įveskite gimimo datą.');
        } elseif ($under14) {
            if (!valid_email($parentEmail)) {
                $errors[] = t('Jaunesniems nei 14 metų reikia tėvų el. pašto - tėvai turės patvirtinti registraciją.');
            } elseif ($parentEmail === $email) {
                $errors[] = t('Tėvų el. paštas turi skirtis nuo tavo el. pašto.');
            }
        } elseif (!in_array(post('photo_consent'), ['0', '1'], true)) {
            $errors[] = t('Pasirink, ar sutinki dėl nuotraukų.');
        }
    }

    if (!$errors) {
        db()->beginTransaction();
        try {
            $status = 'pending_email';
            $accountId = create_account($email, $password, $first, $last, $phone, $status);

            if ($type === 'tevai') {
                foreach ($kids as $k) {
                    $mid = create_member($k['first_name'], $k['last_name'], $k['birth_date'], !empty($k['photo_consent']), (int) ($k['belt_level'] ?? 0) ?: null);
                    // Tėvai patys registruoja vaiką - tai ir yra tėvų sutikimas
                    q('UPDATE members SET parent_consent_at = NOW() WHERE id = ?', [$mid]);
                    link_member($accountId, $mid, 'parent');
                }
            } else {
                // Jaunesniems nei 14 m. sutikimą dėl nuotraukų duoda tėvai
                $mid = create_member($first, $last, $birth, !$under14 && !empty($_POST['photo_consent']), belt_from_post('belt_level'));
                link_member($accountId, $mid, 'self');
            }
            db()->commit();
        } catch (Throwable $ex) {
            db()->rollBack();
            throw $ex;
        }

        $account = q_one('SELECT * FROM accounts WHERE id = ?', [$accountId]);
        send_verification_email($account);
        $_SESSION['reg_email'] = $email;   // „Beveik baigta“ puslapyje: kur siųsta ir „Siųsti dar kartą“
        if ($type === 'pats' && $under14) {
            send_parent_consent_email($parentEmail, $account, q_one('SELECT * FROM members WHERE id = ?', [$mid]));
        }
        redirect('registracija.php?ok=' . ($type === 'pats' && $under14 ? '2' : '1'));
    }
}

page_start(t('Registracija'), ['narrow' => $type === '', 'noindex' => true,
    'description' => t('Susikurkite VšĮ Karate Ateitis nario arba tėvų paskyrą.')]);

// ---------- Sėkmė ----------
if (get('ok') !== '') { ?>
  <div class="panel card">
    <h1 class="styled"><?= te('Beveik baigta!') ?></h1>
    <?php $regEmail = (string) ($_SESSION['reg_email'] ?? ''); ?>
    <ol class="reg-steps">
      <li><strong><?= te('Patvirtinkite savo el. paštą') ?></strong><span><?= te('Paspauskite nuorodą laiške, kurį ką tik išsiuntėme') ?><?= $regEmail !== '' ? ': ' . e($regEmail) : '' ?>.</span></li>
      <?php if (get('ok') === '2'): ?><li><strong><?= te('Tėvai patvirtina sutikimą') ?></strong><span><?= te('Jiems išsiuntėme atskirą laišką.') ?></span></li><?php endif; ?>
      <li><strong><?= te('Treneris priskiria grupę') ?></strong><span><?= te('Kai paskyra bus patvirtinta, pranešime el. paštu.') ?></span></li>
      <li><strong><?= te('Prisijunkite') ?></strong><span><?= te('Matysite savo tvarkaraštį, renginius ir egzaminus.') ?></span></li>
    </ol>
    <p class="muted small" style="margin-top:14px;"><?= te('Laiško nematote? Patikrinkite „Spam“ / „Reklamos“ aplanką.') ?></p>
    <?php if ($regEmail !== ''): ?>
      <form method="post" action="<?= url('prisijungti.php') ?>" style="margin-top:10px;"><?= csrf_field() ?><input type="hidden" name="action" value="resend"><input type="hidden" name="email" value="<?= e($regEmail) ?>">
        <button class="btn btn-ghost btn-sm" type="submit"><?= te('Siųsti laišką dar kartą') ?></button></form>
    <?php endif; ?>
  </div>
<?php
    page_end();
    exit;
}

// ---------- Pasirinkimas ----------
if (!in_array($type, ['tevai', 'pats'], true)) { ?>
  <div class="panel card">
    <h1 class="styled"><?= te('Registracija') ?></h1>
    <p class="muted" style="margin-bottom:20px;"><?= te('Paskyra skirta klubo nariams ir jų tėvams: tvarkaraštis, egzaminai, renginiai.') ?></p>
    <div class="choice-cards">
      <a class="choice-card" href="?tipas=tevai">
        <strong><?= te('Esu tėvai / globėjai') ?></strong>
        <span><?= te('Užregistruosiu vieną ar kelis vaikus') ?></span>
      </a>
      <a class="choice-card" href="?tipas=pats">
        <strong><?= te('Registruojuosi pats') ?></strong>
        <span><?= te('Treniruojuosi pats (-i). Jaunesniems nei 14 m. reikės tėvų sutikimo') ?></span>
      </a>
    </div>
    <hr class="divider">
    <ul class="reg-other small">
      <li><?= te('Dar nesitreniruojate?') ?> <a href="<?= url('index.php#registracija') ?>"><?= te('Pirmiausia užsirašykite į 2 nemokamas treniruotes') ?></a></li>
      <li><?= te('Vaikas jau turi vardą ir PIN?') ?> <a href="<?= url('prisijungti.php?kaip=vaikas') ?>"><?= te('Prisijungti su PIN') ?></a></li>
      <li><?= te('Jau turite paskyrą?') ?> <a href="<?= url('prisijungti.php') ?>"><?= te('Prisijunkite') ?></a></li>
    </ul>
  </div>
<?php
    page_end();
    exit;
}

$kidsInput = array_values((array) ($v['kids'] ?? [[]])) ?: [[]];
?>
<div class="page-head">
  <a class="small" href="<?= url('registracija.php') ?>"><?= te('← Atgal') ?></a>
  <h1 class="styled" style="margin-top:8px;"><?= $type === 'tevai' ? t('Tėvų registracija') : t('Nario registracija') ?></h1>
</div>
<?= form_errors($errors) ?>
<?php if (!empty($haveAccount)): ?>
  <p class="row" style="gap:10px; margin-bottom:16px;"><a class="btn btn-primary btn-sm" href="<?= url('prisijungti.php') ?>"><?= te('Prisijungti') ?></a> <a class="btn btn-ghost btn-sm" href="<?= url('slaptazodis.php') ?>"><?= te('Atkurti slaptažodį') ?></a></p>
<?php endif; ?>

<form method="post" class="form" id="regForm">
  <?= csrf_field() ?>
  <input type="hidden" name="tipas" value="<?= e($type) ?>">
  <div style="position:absolute; left:-9999px;" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>

  <div class="grid-2">
    <div class="panel card">
      <h2><?= $type === 'tevai' ? t('Jūsų duomenys') : t('Tavo duomenys') ?></h2>
      <p class="hint reg-also"><?= $type === 'tevai' ? te('Treniruojatės ir patys? Save pridėsite po registracijos, Nustatymuose.') : te('Turi vaikų klube? Juos pridėsi po registracijos, Nustatymuose.') ?></p>
      <div class="form">
        <div class="form-row">
          <label><?= te('Vardas') ?> <input type="text" name="first_name" value="<?= e($v['first_name'] ?? '') ?>" autocomplete="given-name" required></label>
          <label><?= te('Pavardė') ?> <input type="text" name="last_name" value="<?= e($v['last_name'] ?? '') ?>" autocomplete="family-name" required></label>
        </div>
        <?php if ($type === 'pats'): ?>
          <label><?= te('Gimimo data') ?>
            <?= date_parts_field('birth_date', $v['birth_date'] ?? null) ?>
          </label>
          <label><?= te('Diržas') ?> <span class="hint"><?= te('nežinai ar dar neturi - palik tuščią, treneris nurodys') ?></span>
            <select name="belt_level"><?= belt_options(!empty($v['belt_level']) ? (int) $v['belt_level'] : null, t('— nežinau / dar neturiu —')) ?></select>
          </label>
        <?php endif; ?>
        <label><?= te('El. paštas') ?> <span class="hint"><?= $type === 'tevai' ? te('juo prisijungsite') : te('juo prisijungsi') ?></span>
          <input type="email" name="email" value="<?= e($v['email'] ?? '') ?>" autocomplete="email" required>
        </label>
        <label><?= te('Telefonas') ?> <?= $type === 'pats' ? ('<span class="hint">' . t('nebūtina') . '</span>') : '' ?>
          <input type="tel" name="phone" value="<?= e($v['phone'] ?? '') ?>" autocomplete="tel" <?= $type === 'tevai' ? 'required' : '' ?>>
        </label>
        <div class="form-row">
          <label><?= te('Slaptažodis') ?> <span class="hint"><?= te('bent {n} simboliai', ['n' => MIN_PASSWORD]) ?></span>
            <input type="password" name="password" autocomplete="new-password" minlength="<?= MIN_PASSWORD ?>" required>
          </label>
          <label><?= te('Pakartokite') ?>
            <input type="password" name="password2" autocomplete="new-password" required>
          </label>
        </div>
      </div>
    </div>

    <div class="panel card">
      <?php if ($type === 'tevai'): ?>
        <h2><?= te('Vaikai') ?></h2>
        <div id="kids" class="form">
          <?php foreach ($kidsInput as $i => $k): ?>
            <fieldset class="kid">
              <legend><?= te('Vaikas') ?></legend>
              <div class="form-row">
                <label><?= te('Vardas') ?> <input type="text" name="kids[<?= $i ?>][first_name]" value="<?= e($k['first_name'] ?? '') ?>"></label>
                <label><?= te('Pavardė') ?> <input type="text" name="kids[<?= $i ?>][last_name]" value="<?= e($k['last_name'] ?? '') ?>"></label>
              </div>
              <label><?= te('Gimimo data') ?> <?= date_parts_field("kids[$i][birth_date]", $k['birth_date'] ?? null, false) ?></label>
              <label><?= te('Diržas') ?> <span class="hint"><?= te('nežinote - palikite tuščią') ?></span><select name="kids[<?= $i ?>][belt_level]"><?= belt_options(!empty($k['belt_level']) ? (int) $k['belt_level'] : null, t('— nežinau / dar neturi —')) ?></select></label>
              <?= photo_consent_choice("kids[$i][photo_consent]", $k['photo_consent'] ?? null, t('Ar sutinkate, kad klubas skelbtų vaiko nuotraukas ir vaizdo įrašus iš treniruočių ir renginių (svetainėje, socialiniuose tinkluose)?')) ?>
            </fieldset>
          <?php endforeach; ?>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="addKid" style="margin-top:14px;"><?= te('+ Pridėti dar vieną vaiką') ?></button>
      <?php else: ?>
        <h2><?= te('Sutikimai') ?></h2>
        <div class="form">
          <div id="under14" class="flash flash-info" style="display:none; margin:0;">
            <?= te('Kadangi tau dar nėra 14 metų, registraciją turi patvirtinti tėvai. Įvesk jų el. paštą - išsiųsime jiems laišką.
            Sutikimą dėl nuotraukų skelbimo duos tėvai.') ?>
          </div>
          <label id="parentEmailWrap" style="display:none;"><?= te('Tėvų / globėjų el. paštas') ?>
            <input type="email" name="parent_email" value="<?= e($v['parent_email'] ?? '') ?>">
          </label>
          <div id="photoWrap"><?= photo_consent_choice('photo_consent', $v['photo_consent'] ?? null, t('Ar sutinki, kad klubas skelbtų tavo nuotraukas ir vaizdo įrašus iš treniruočių ir renginių?')) ?></div>
          <p class="hint"><?= te('Neturi savo el. pašto? Tegul tėvai tave užregistruoja per') ?> <a href="?tipas=tevai"><?= te('tėvų registraciją') ?></a> <?= te('- vėliau jie galės pakviesti tave prisijungti.') ?></p>
        </div>
      <?php endif; ?>
      <hr class="divider">
      <label class="check"><input type="checkbox" name="data_consent" value="1" required <?= !empty($v['data_consent']) ? 'checked' : '' ?>>
        <span><?= te('Susipažinau su') ?> <a href="<?= url('privatumas.php') ?>" target="_blank"><?= te('privatumo politika') ?></a> <?= te('- kaip klubas tvarko pateiktus duomenis.') ?></span></label>
      <button class="btn btn-primary btn-block" type="submit" style="margin-top:18px;"><?= te('Registruotis') ?></button>
      <p class="hint" style="margin-top:10px;"><?= te('Paskyrą patvirtins treneris ir priskirs grupę.') ?></p>
    </div>
  </div>
</form>

<script>
<?php if ($type === 'tevai'): ?>
(function () {
  var kids = document.getElementById('kids'), max = <?= MAX_KIDS ?>;
  document.getElementById('addKid').addEventListener('click', function () {
    var all = kids.querySelectorAll('.kid');
    if (all.length >= max) return;
    var copy = all[all.length - 1].cloneNode(true), idx = all.length;
    copy.querySelectorAll('input, select').forEach(function (inp) {
      inp.name = inp.name.replace(/kids\[\d+\]/, 'kids[' + idx + ']');
      if (inp.type === 'checkbox' || inp.type === 'radio') inp.checked = false; else inp.value = '';
    });
    kids.appendChild(copy);
    if (idx + 1 >= max) this.style.display = 'none';
  });
})();
<?php else: ?>
(function () {
  var by = document.querySelector('[name="birth_date[y]"]'), bm = document.querySelector('[name="birth_date[m]"]'), bdd = document.querySelector('[name="birth_date[d]"]');
  function update() {
    var under = false;
    if (by.value && bm.value && bdd.value) {
      var b = new Date(+by.value, +bm.value - 1, +bdd.value), t = new Date();
      var age = t.getFullYear() - b.getFullYear() - ((t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) ? 1 : 0);
      under = age < <?= CONSENT_AGE ?>;
    }
    document.getElementById('under14').style.display = under ? '' : 'none';
    document.getElementById('parentEmailWrap').style.display = under ? '' : 'none';
    document.getElementById('photoWrap').style.display = under ? 'none' : '';
    document.querySelectorAll('#photoWrap input').forEach(function (i) { i.disabled = under; });   // paslėpto pasirinkimo nereikalaujame
    document.querySelector('[name=parent_email]').required = under;
  }
  [by, bm, bdd].forEach(function (s) { s.addEventListener('change', update); }); update();
})();
<?php endif; ?>
</script>
<?php
page_end();
