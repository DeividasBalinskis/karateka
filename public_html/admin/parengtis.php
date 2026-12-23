<?php
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('settings');
if (!billing_ready()) { redirect('admin/kopijos.php'); }

// Automatiškai nustatoma tik tai, ką galima patikrinti. Sprendimus pažymi pats administratorius.
$seller = invoice_seller();
$missing = invoice_seller_missing($seller);
$rates = q_all('SELECT id,price_visit,price_cap FROM training_groups WHERE is_active=1 AND price_visit>0 ORDER BY id');
$cert = (int)q_value('SELECT revision FROM club_certificate WHERE id=1');
$requirements = q_all("SELECT id,belt_level,title,body FROM belt_requirements WHERE TRIM(title)<>'' ORDER BY id");
$lessons = q_all("SELECT l.id,l.folder_id,l.updated_at,COUNT(b.id) AS parts FROM lessons l JOIN lesson_blocks b ON b.lesson_id=l.id
    WHERE l.is_published=1 AND l.audience='karateka' GROUP BY l.id,l.folder_id,l.updated_at ORDER BY l.id");
$folders = lesson_folders();
$viewer = ['staff'=>false,'tags'=>[],'belts'=>array_keys(BELTS)];
$lessons = array_values(array_filter($lessons,fn($l) => (!$l['folder_id'] || isset($folders[$l['folder_id']]))
    && viewer_folder_ok($viewer,$folders,$l['folder_id'] === null ? null : (int)$l['folder_id'])));
$tests = q_all("SELECT q.id,COUNT(qq.id) AS questions FROM quizzes q JOIN quiz_questions qq ON qq.quiz_id=q.id AND qq.is_draft=0
    JOIN (SELECT question_id FROM quiz_answers GROUP BY question_id HAVING COUNT(*)>=2 AND MAX(is_correct)=1) valid ON valid.question_id=qq.id
    WHERE q.is_published=1 AND q.audience='karateka' GROUP BY q.id ORDER BY q.id");
$exam = exam_prices();
$grades = exam_grades();
$unpriced = array_column(array_diff_key($grades,$exam),0);
$priceInfo = count($exam) . ' / ' . count($grades);
if ($unpriced) { $priceInfo .= ' · ' . t('Trūksta') . ' ' . implode(', ',$unpriced); }
$owner = t('Klubo vadovas');
$tech = t('Svetainės administratorius');
$trainer = t('Treneris');
$items = [
  'seller'=>[$owner,t('Rekvizitai'),t('Su buhalteriu patikrinkite gavėją, IBAN, PVM, seriją, kitą numerį ir mokėjimo terminą.'),
    'admin/saskaitos.php?skiltis=rekvizitai',$missing ? t('Trūksta') . ' · ' . implode(', ',$missing) : '',$seller],
  'fees'=>[$owner,t('Mokestis pagal lankomumą'),t('Grupėje įrašykite treniruotės kainą ir mėnesio ribą. Fiksuotą sumą galite įvesti skiltyje „Mėnesio mokestis“.'),
    'admin/grupes.php','',$rates],
  'family'=>[$owner,t('Mokėtojas'),t('Patikrinkite, ar prie vaiko pridėta teisinga tėvų paskyra. Jei mokėtojų keli, pasirinkite vieną prieš kurdami juodraštį.'),
    'admin/nariai.php'],
  'month'=>[$owner,t('Mėnesio mokestis'),t('Pasirinkite grupę ir mėnesį. Palyginkite lankymus, ribą ir mokėtoją. Patvirtinkite tik patikrintus juodraščius.'),
    'admin/saskaitos.php?skiltis=menesio','',[$rates,$seller]],
  'bank'=>[$owner,t('Įmokų importas'),t('Sutarkite, kas sutikrins pavedimus. Įmokas galima įrašyti po vieną arba pagal CSV pavyzdį. Bankas automatiškai nesinchronizuojamas.'),
    'admin/saskaitos.php?skiltis=importas'],
  'cert'=>[$owner,t('Sertifikato šablonas'),t('Paruoškite foną iš PSD, patikrinkite vardą, diržą, datą ir parašą.'),
    'admin/sertifikatai.php',$cert ? '' : t('Reikia šablono'),$cert],
  'exam'=>[$owner,t('Egzamino kaina'),t('Įrašykite kainas pagal diržą ir pavedimo instrukciją tėvams.') . ' ' . $priceInfo,
    'admin/egzaminai.php#kainos',$unpriced || !exam_pay_info() ? t('Patikrinkite kainas ir mokėjimo informaciją.') : '',[$exam,exam_pay_info()]],
  'course'=>[$trainer,t('Egzamino programa'),t('Peržiūrėkite kiekvieno diržo reikalavimus ir patvirtinimo tvarką.'),'admin/programa.php',$requirements ? '' : t('Įrašykite egzamino programos punktus.'),$requirements],
  'media'=>[$trainer,t('Pamokos'),t('Įkelkite medžiagą į diržo aplanką ir patikrinkite ją nario režimu.'),'pamokos.php?tvarkyti=1',
    $lessons ? '' : t('Įkelkite ir paskelbkite pamoką nariams.'),$lessons],
  'quiz'=>[$trainer,t('Testai'),t('Atidarykite testą, įkelkite klausimus, patikrinkite teisingus atsakymus ir peržiūrą.'),'admin/testai.php',
    $tests ? '' : t('Paskelbkite testą nariams su patvirtintais klausimais.'),$tests],
  'club'=>[$owner,t('Kontaktai'),t('Patikrinkite viešus kontaktus, instruktorius, logotipus ir leidimus nuotraukoms.'),'index.php?redaguoti=1#kontaktai'],
  'times'=>[$owner,t('Tvarkaraštis ir kainos'),t('Suderinkite viešus laikus ir kainas su grupių mokesčiais.'),'admin/tvarkarastis.php'],
  'privacy'=>[$owner,t('Privatumo politika'),t('Patvirtinkite, kur pasirašomos sutartys ir kas tvarko šeimų duomenis. Pataisas perduokite svetainės administratoriui.'),'privatumas.php'],
  'access'=>[$tech,t('Paskyros ir rolės'),t('Patikrinkite administratorių ir trenerių teises.'),'admin/paskyros.php'],
  'backup'=>[$tech,t('Atsarginės kopijos ir sistema'),t('Patikrinkite naujausią kopiją ir duomenų bazės versiją.'),'admin/kopijos.php'],
  'mail'=>[$tech,t('El. paštas'),t('SMTP nustatomas serveryje. Prieš siųsdami šeimoms patikrinkite laišką savo bandomojoje paskyroje.'),'admin/pranesimai.php'],
  'register'=>[$owner,t('Registracija'),t('Patikrinkite, kurias registracijas atversite. Keisdami jungiklį iš karto išsaugote pakeitimą.'),'admin/nustatymai.php#registracija'],
];
$revisions = [];
foreach ($items as $k=>$it) { $revisions[$k] = hash('sha256',serialize([$k,$it[5] ?? null])); }
if (is_post()) {
    csrf_check();
    $k = post('item');
    if (!isset($items[$k]) || post('revision') !== $revisions[$k]) {
        flash('err',t('Duomenys pasikeitė. Atnaujinkite puslapį.'));
        redirect('admin/parengtis.php');
    }
    if (post('mode') === 'check' && empty($items[$k][4])) {
        q('INSERT INTO club_checks(item_key,revision,checked_by) VALUES(?,?,?)
           ON DUPLICATE KEY UPDATE revision=VALUES(revision),checked_by=VALUES(checked_by),checked_at=NOW()',
          [$k,$revisions[$k],(int)$me['id']]);
    } elseif (post('mode') === 'reopen') {
        q('DELETE FROM club_checks WHERE item_key=? AND revision=?',[$k,$revisions[$k]]);
    }
    redirect('admin/parengtis.php#' . $k);
}
$history = array_column(q_all('SELECT * FROM club_checks'),'revision','item_key');
$blockedItems = array_filter($items,static fn($it)=>!empty($it[4]));
$done = array_diff_key(array_intersect_assoc($revisions,$history),$blockedItems);
page_start(t('Klubo paruošimas'), ['admin'=>true]);
?>
<div class="setup-home">
 <div class="page-head"><h1 class="styled"><?= te('Klubo paruošimas') ?></h1>
   <?php if (club_ideas_access()): ?><a class="btn btn-ghost btn-sm" href="<?= url('admin/idejos.php') ?>"><?= icon('book') ?> <?= te('36 idėjos ir gidas') ?></a><?php endif; ?>
 </div>
 <div class="learn-next setup-meter">
   <div><h2><?= te('Patikrinta') ?> · <?= count($done) ?> / <?= count($items) ?></h2>
   <span><?= te('Žymos bendros administratoriams. Jos nepakeičia nustatymų.') ?></span></div>
   <progress value="<?= count($done) ?>" max="<?= count($items) ?>" aria-label="<?= te('Patikrinta') ?>"></progress>
 </div>
 <?php if ($blockedItems): ?>
 <nav class="setup-notices" aria-label="<?= te('Trūksta duomenų') ?>">
   <strong><?= te('Trūksta duomenų') ?></strong>
   <?php foreach ($blockedItems as $k=>$it): ?>
     <a class="setup-needed" href="#<?= $k ?>"><?= e($it[1]) ?> ↓</a>
   <?php endforeach; ?>
 </nav>
 <?php endif; ?>
 <?php foreach (['bank'=>[t('Sąskaitos ir mokėjimai'),'bank',0,5], 'exam'=>[t('Mokymai ir egzaminai'),'cap',5,5],
   'club'=>[t('Klubas ir prieiga'),'building',10,7]] as [$title,$ic,$start,$length]): ?>
 <section class="setup-group panel card">
   <h2><?= icon($ic) ?> <?= e($title) ?></h2>
   <?php foreach (array_slice($items,$start,$length,true) as $k=>$it):
      [$who,$name,$help,$path]=$it;
      $blocked=!empty($it[4]); $checked=isset($done[$k]); ?>
    <div id="<?= $k ?>" class="setup-line">
      <div>
        <span class="setup-by"><?= e($who) ?></span>
        <h3><a href="<?= e(url($path)) ?>"><?= e($name) ?> <?= icon('arrow-right') ?></a></h3>
        <p><?= e($help) ?></p>
        <?php if ($k==='media' || $k==='quiz'): ?><small><?= te('Paskelbta nariams') ?> · <?= count($it[5]) ?></small><?php endif; ?>
        <?php if ($k==='fees'): ?><small><?= te('Grupių su tarifu') ?> · <?= count($rates) ?></small><?php endif; ?>
      </div>
      <?php if ($blocked): ?><a href="<?= e(url($path)) ?>" class="setup-needed"><?= icon('edit') ?> <?= e($it[4]) ?></a>
      <?php else: ?>
      <form method="post"><?= csrf_field() ?>
        <input type="hidden" name="item" value="<?= $k ?>"><input type="hidden" name="revision" value="<?= $revisions[$k] ?>">
        <button class="btn btn-ghost btn-sm" type="submit" name="mode" value="<?= $checked?'reopen':'check' ?>" aria-pressed="<?= $checked?'true':'false' ?>">
          <?= icon($checked?'check':'eye') ?> <?= $checked ? te('Patikrinta') : te('Pažymėti patikrintu') ?>
        </button>
      </form>
      <?php endif; ?>
    </div>
   <?php endforeach; ?>
 </section>
 <?php endforeach; ?>
</div>
<?php page_end();
