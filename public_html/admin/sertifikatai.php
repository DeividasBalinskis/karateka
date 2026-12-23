<?php
// Egzaminų sertifikatai. Iš PSD paimamas tik matomas fonas, dalyviai lieka protokole.
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('exams');
if (!billing_ready()) { redirect('admin/kopijos.php'); }
header('Cache-Control: private, no-store');
$id = (int)get('id');
$back = 'admin/sertifikatai.php' . ($id ? '?id=' . $id : '');
$event = $id ? q_one("SELECT id,title,starts_on FROM events WHERE id=? AND type='exam'",[$id]) : null;
if ($id && (!$event || !can('exam_protocols',$me) || !exam_protocol_ready())) { not_found(); }
$row = q_one('SELECT * FROM club_certificate WHERE id=1');
if (get('fonas')) {
    if (!$row || (int)get('fonas') !== (int)$row['revision']) { not_found(); }
    header('Content-Type: image/jpeg');
    header('X-Content-Type-Options: nosniff');
    exit(base64_decode($row['artwork']));
}
$labels=['name'=>t('Vardas Pavardė'),'grade'=>t('Diržas'),'date'=>t('Data'),'sign'=>t('Pasirašo')];
$fields = $row ? json_decode($row['fields'],true) : [
    'name'=>[50,40,4], 'grade'=>[50,52,2.7], 'date'=>[50,65,2.1], 'sign'=>[50,80,2.1], 'signer'=>''
];
if (is_post()) {
    csrf_check();
    try {
        $revision = (int)($row['revision'] ?? 0);
        if ((int)post('revision') !== $revision) { throw new DomainException(t('Duomenys pasikeitė. Atnaujinkite puslapį.')); }
        $art = $row['artwork'] ?? '';
        if (isset($_FILES['art'])) {
            $f = $_FILES['art'];
            if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name']) || $f['size'] > 3000000) {
                throw new DomainException(t('Patikrinkite failą.'));
            }
            $info = @getimagesize($f['tmp_name']);
            if (!$info || $info[2] !== IMAGETYPE_JPEG || $info[0]*$info[1] > 12500000 || min($info[0],$info[1]) < 600
                || abs(max($info[0],$info[1])/min($info[0],$info[1])-sqrt(2)) > .04) {
                throw new DomainException(t('Pasirinkite A4 formato foną.'));
            }
            $art = base64_encode(file_get_contents($f['tmp_name']));
        }
        if (!$art) { throw new DomainException(t('Reikia šablono')); }
        $values = ['signer'=>mb_substr(post('signer'),0,100)];
        foreach ($labels as $key=>$label) {
            foreach (['x','y','size'] as $field) {
                $val = post($key.'_'.$field);
                if (!is_numeric($val) || (float)$val < 1 || (float)$val > ($field==='size' ? 8 : 99)) {
                    throw new DomainException(t('Patikrinkite laukų vietas.'));
                }
                $values[$key][] = round((float)$val,1);
            }
        }
        $args = [$art,json_encode($values,JSON_UNESCAPED_UNICODE),(int)$me['id']];
        if ($row) {
            $result = q('UPDATE club_certificate SET artwork=?,fields=?,updated_by=?,revision=revision+1,updated_at=NOW() WHERE id=1 AND revision=?',array_merge($args,[$revision]));
        } else {
            $result = q('INSERT IGNORE INTO club_certificate(artwork,fields,updated_by,id,revision) VALUES(?,?,?,1,1)',$args);
        }
        if (!$result->rowCount()) { throw new DomainException(t('Duomenys pasikeitė. Atnaujinkite puslapį.')); }
        flash('ok',t('Šablonas išsaugotas.'));
    } catch (DomainException $e) { flash('err',$e->getMessage()); }
    redirect($back);
}
$people = [];
$incomplete = [];
if ($event) {
    foreach (exam_protocol_rows($id) as $student) {
        if ($student['result'] !== 'passed') { continue; }
        if (trim((string)$student['name']) === '' || trim((string)$student['kyu']) === '') {
            $incomplete[] = $student['number'];
        } else {
            $people[] = [$student['name'], (string)$student['kyu'],$event['starts_on']];
        }
    }
}
page_start(t('Sertifikato šablonas'), ['admin'=>true]);
?>
<div class="page-head">
  <a href="<?= e(url($id ? 'admin/egzamino-protokolas.php?id='.$id : 'admin/parengtis.php#cert')) ?>">← <?= $id ? te('Protokolas') : te('Klubo paruošimas') ?></a>
  <h1 class="styled"><?= te('Sertifikato šablonas') ?></h1>
</div>
<section class="panel card">
  <h2><?= te('Paruoškite originalą') ?></h2>
  <ol class="cert-tips">
    <li><?= te('PSD kopijoje paslėpkite vardą, diržą, datą ir kitus kintamus įrašus. Palikite A4 foną ir pastovų tekstą.') ?></li>
    <li><?= te('Naudokite nepermatomą A4 foną. Tinka 8 bitų RGB PSD su suderinamumo peržiūra, be papildomų kanalų. Arba eksportuokite PNG ar JPG. PSD sluoksniai lieka kompiuteryje.') ?></li>
    <li><?= te('Sulygiuokite tekstą su fonu. Išsaugotas šablonas bendras visiems egzaminams. Spausdinkite iš egzamino protokolo.') ?></li>
  </ol>
</section>
<form class="panel card form cert-form" id="certForm" method="post" enctype="multipart/form-data"
  data-reload="<?= te('Duomenys pasikeitė. Atnaujinkite puslapį.') ?>"
  data-bad="<?= te('Nepavyko perskaityti fono. Eksportuokite A4 formato PNG arba JPG.') ?>"
  data-changed="<?= te('Prieš spausdindami išsaugokite pakeitimus.') ?>">
  <?= csrf_field() ?><input type="hidden" name="revision" value="<?= (int)($row['revision'] ?? 0) ?>">
  <label class="file-drop">
    <input type="file" id="artFile" accept=".psd,.png,.jpg,.jpeg">
    <span class="fd-ico"><?= icon('upload') ?></span>
    <span class="fd-text"><b><?= te('Pasirinkti foną') ?></b><span class="fd-hint">PSD, PNG, JPG</span>
      <span class="fd-name" aria-live="polite"></span></span>
  </label>
  <p class="hint"><?= te('Serveryje išsaugomas tik spaudai paruoštas JPG. Rekomenduojama 2480 × 3508 taškų.') ?></p>
  <p role="status" id="certState"><?= $row ? te('Išsaugota') . ' · ' . e($row['updated_at']) : te('Reikia šablono') ?></p>
  <div class="cert-grid">
    <div>
      <label><?= te('Pasirašo') ?><input type="text" name="signer" maxlength="100" value="<?= e($fields['signer']) ?>"></label>
      <p class="hint"><?= te('Vieta procentais nuo kairės ir viršaus. Dydis procentais nuo lapo pločio.') ?></p>
      <?php foreach ($labels as $key=>$label): ?>
        <fieldset><legend><?= e($label) ?></legend>
          <?php foreach (['x'=>t('Iš kairės'),'y'=>t('Iš viršaus'),'size'=>t('Dydis')] as $field=>$title): ?>
            <label><?= e($title) ?><input type="number" step="0.1" min="1" max="<?= $field==='size' ? 8 : 99 ?>" required
              name="<?= $key.'_'.$field ?>" value="<?= e((string)$fields[$key][array_search($field,['x','y','size'])]) ?>"></label>
          <?php endforeach; ?>
        </fieldset>
      <?php endforeach; ?>
    </div>
    <div>
      <b><?= te('Peržiūra') ?></b>
      <p class="hint"><?= te('Tekstą lape galite nutempti pirštu arba pele. Tikslią vietą ir dydį nustatykite skaičiais.') ?></p>
      <div class="cert-page" id="sample">
        <img alt=""<?= $row ? ' src="'.e(url($back . ($id ? '&' : '?') . 'fonas=' . $row['revision'])).'"' : ' hidden' ?>>
        <span data-field="name"><?= te('Vardas Pavardė') ?></span><span data-field="grade">8 kyu</span>
        <span data-field="date"><?= date('Y-m-d') ?></span><span data-field="sign"></span>
      </div>
    </div>
  </div>
  <button class="btn btn-primary" type="submit" disabled><?= icon('check') ?> <?= te('Išsaugoti šabloną') ?></button>
</form>
<?php if ($event): ?>
<section class="panel card">
  <h2><?= e($event['title']) ?></h2>
  <p><?= te('Spausdinami tik išlaikiusiųjų sertifikatai. Patikrinkite vardus ir diržus. Laiškai nesiunčiami.') ?></p>
  <?php if ($incomplete): ?>
    <p class="flash flash-err"><?= te('Prieš spausdindami protokole įrašykite trūkstamą vardą arba diržą.') ?>
      <a href="<?= e(url('admin/egzamino-protokolas.php?id='.$id)) ?>"><?= te('Protokolas') ?> · <?= e(implode(', ', $incomplete)) ?></a>
    </p>
  <?php elseif (!$people): ?><p><?= te('Išlaikiusiųjų dar nėra.') ?></p>
  <?php elseif ($row): ?>
    <div class="cert-roll">
      <?php foreach ($people as [$name,$grade,$date]): ?>
        <div class="cert-page">
          <img alt="" src="<?= e(url($back . '&fonas=' . $row['revision'])) ?>">
          <span data-field="name"><?= e($name) ?></span><span data-field="grade"><?= e($grade) ?></span>
          <span data-field="date"><?= e($date) ?></span><span data-field="sign"><?= e($fields['signer']) ?></span>
        </div>
      <?php endforeach; ?>
    </div>
    <button class="btn btn-primary" id="certPrint" disabled><?= te('Spausdinti arba saugoti PDF') ?> (<?= count($people) ?>)</button>
  <?php endif; ?>
</section>
<?php endif; ?>
<script defer src="<?= e(asset_url('assets/certificates.js')) ?>"></script>
<?php page_end();
