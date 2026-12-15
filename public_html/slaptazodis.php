<?php
// Slaptažodžio atkūrimas: 1) prašymas el. paštu, 2) naujo slaptažodžio nustatymas per nuorodą
require __DIR__ . '/app/bootstrap.php';

$t = get('t') ?: post('t');
$errors = [];

if ($t !== '') {
    $token = token_find('password_reset', $t);
    if ($token && is_post()) {
        csrf_check();
        $pw = (string) ($_POST['password'] ?? '');
        if (mb_strlen($pw) < MIN_PASSWORD) {
            $errors[] = (t('Slaptažodis turi būti bent') . ' ') . MIN_PASSWORD . (' ' . t('simbolių.'));
        } elseif ($pw !== ($_POST['password2'] ?? '')) {
            $errors[] = t('Slaptažodžiai nesutampa.');
        } else {
            token_use((int) $token['id']);
            account_password_set((int) $token['account_id'], $pw, 'reset');   // C1: visi kiti įrenginiai atjungiami
            // Nuoroda laiške patvirtina ir el. paštą
            q('UPDATE accounts SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ?', [$token['account_id']]);
            advance_account_status((int) $token['account_id']);
            flash('ok', t('Slaptažodis pakeistas, kiti įrenginiai atjungti. Galite prisijungti.'));
            redirect('prisijungti.php');
        }
    }
    page_start(t('Naujas slaptažodis'), ['narrow' => true, 'noindex' => true]);
    if (!$token) { ?>
      <div class="panel card">
        <h1><?= te('Nuoroda nebegalioja') ?></h1>
        <p class="muted"><?= te('Nuoroda galioja 1 valandą ir tik vieną kartą.') ?></p>
        <p style="margin-top:16px;"><a class="btn btn-primary" href="<?= url('slaptazodis.php') ?>"><?= te('Gauti naują nuorodą') ?></a></p>
      </div>
    <?php } else { ?>
      <div class="panel card">
        <h1 class="styled"><?= te('Naujas slaptažodis') ?></h1>
        <?= form_errors($errors) ?>
        <form method="post" class="form">
          <?= csrf_field() ?>
          <input type="hidden" name="t" value="<?= e($t) ?>">
          <label><?= te('Naujas slaptažodis') ?> <span class="hint"><?= te('bent {n} simboliai', ['n' => MIN_PASSWORD]) ?></span>
            <input type="password" name="password" autocomplete="new-password" minlength="<?= MIN_PASSWORD ?>" required>
          </label>
          <label><?= te('Pakartokite slaptažodį') ?>
            <input type="password" name="password2" autocomplete="new-password" required>
          </label>
          <button class="btn btn-primary btn-block" type="submit"><?= te('Išsaugoti') ?></button>
        </form>
      </div>
    <?php }
    page_end();
    exit;
}

if (is_post()) {
    csrf_check();
    $email = normalize_email(post('email'));
    $a = valid_email($email) ? q_one('SELECT * FROM accounts WHERE email = ? AND status <> "disabled"', [$email]) : null;
    // Ne daugiau 3 laiškų per valandą vienam adresui
    $recent = (int) q_value('SELECT COUNT(*) FROM email_tokens WHERE purpose = "password_reset" AND email = ? AND created_at > NOW() - INTERVAL 1 HOUR', [$email]);
    if ($a && $recent < 3) {
        $token = token_create('password_reset', $a['email'], (int) $a['id']);
        mail_send_tpl($a['email'], 'password_reset', ['name' => $a['first_name'], 'link' => abs_url('slaptazodis.php?t=' . $token)], account_lang($a));
    }
    // Atsakymas visada vienodas, kad nebūtų galima tikrinti, kurie el. paštai registruoti
    flash('ok', t('Jei toks el. paštas registruotas, išsiuntėme nuorodą slaptažodžiui atkurti.'));
    redirect('slaptazodis.php');
}

page_start(t('Slaptažodžio atkūrimas'), ['narrow' => true, 'noindex' => true]);
?>
<div class="panel card">
  <h1 class="styled"><?= te('Pamiršote slaptažodį?') ?></h1>
  <p class="muted" style="margin-bottom:18px;"><?= te('Įveskite el. paštą - atsiųsime nuorodą naujam slaptažodžiui nustatyti.') ?></p>
  <form method="post" class="form">
    <?= csrf_field() ?>
    <label><?= te('El. paštas') ?>
      <input type="email" name="email" autocomplete="email" required autofocus>
    </label>
    <button class="btn btn-primary btn-block" type="submit"><?= te('Siųsti nuorodą') ?></button>
  </form>
  <p class="small login-note"><?= te('Vaikas pamiršo PIN? Naują nustato tėvai: prisijungę savo paskyroje, Nustatymai → „Prisijungimas vaikui“.') ?></p>
  <hr class="divider">
  <a class="small" href="<?= url('prisijungti.php') ?>"><?= te('← Grįžti į prisijungimą') ?></a>
</div>
<?php
page_end();
