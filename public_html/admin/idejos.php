<?php
require dirname(__DIR__) . '/app/bootstrap.php';
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
if (!club_ideas_environment()) { http_response_code(404); exit; }
$me = require_can('testing');
$aid = (int)$me['id'];
$book = require APP_DIR . '/ideju_turinys.php';
$guide = get('gidas') === '1';
$entries = [];
$pics = [];
foreach ($book['guide'] as $g) { $entries[$g[0]] = $g; $pics += $g[5]; }
foreach ($book['groups'] as $group) {
    foreach ($group[2] as $entry) { $entries[$entry[0]] = $entry; }
}
if (get('foto') !== '') {
    $id = get('foto');
    if (!isset($pics[$id])) { http_response_code(404); exit; }
    $images = require APP_DIR . '/ideju_vaizdai.php';
    header('Content-Type: image/png');
    header('X-Content-Type-Options: nosniff');
    exit(base64_decode($images[$id]));
}
if (!q_value("SELECT 1 FROM db_versija WHERE failas='069_idejos.sql'")) { redirect('admin/kopijos.php'); }
$uri = 'admin/idejos.php' . ($guide ? '?gidas=1' : '');
if (is_post()) {
    csrf_check();
    $key = post('key');
    $note = post('note');
    $rev = post('revision');
    $liked = post('liked') === '1' ? 1 : 0;
    $async = post('ajax') === '1';
    if (!isset($entries[$key]) || ($key[0] === 'g') !== $guide || !ctype_digit($rev)
        || mb_strlen($note)>1200 || !in_array(post('liked'),['','1'],true)) {
        http_response_code(422); exit;
    }
    // Redaguojama tik savo eilutė. Neperrašome naujesnio įrašo iš kito telefono.
    if ((int)$rev === 0) {
        try {
            q('INSERT INTO club_idea_marks(item_key,account_id,liked,comment_text) VALUES(?,?,?,?)',[$key,$aid,$liked,$note]);
            $saved = true;
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? null) != 1062) { throw $e; }
            $saved = false;
        }
    } else {
        $saved = q('UPDATE club_idea_marks SET liked=?,comment_text=?,revision=revision+1 WHERE item_key=? AND account_id=? AND revision=?',
            [$liked,$note,$key,$aid,(int)$rev])->rowCount() === 1;
    }
    if ($async) {
        header('Content-Type: application/json; charset=utf-8');
        if (!$saved) { http_response_code(409); }
        exit(json_encode(['saved'=>$saved,'revision'=>(int)$rev+1]));
    }
    flash($saved?'ok':'err', $saved?t('Išsaugota.'):t('Duomenys pasikeitė. Atnaujinkite puslapį.'));
    redirect($uri.'#'.$key);
}
$marks = [];
foreach (q_all("SELECT m.*,a.id,a.first_name,a.status,a.role,a.is_tester FROM club_idea_marks m JOIN accounts a ON a.id=m.account_id
                ORDER BY m.updated_at DESC, m.account_id") as $row) {
    if (!can('testing',$row)) { continue; }
    $marks[$row['item_key']][(int)$row['account_id']] = $row;
}
function idea_review($key,$marks,$aid,$uri): void
{
    $own = $marks[$aid] ?? [];
    unset($marks[$aid]);
    ?>
    <div class="ir-others">
      <?php foreach ($marks as $r): if (!$r['liked'] && $r['comment_text']==='') { continue; } ?>
        <div><b><?= e($r['first_name'] ?: t('Administratorius')) ?></b> <?= $r['liked'] ? ' · ♥ '.te('Patinka') : '' ?>
        <?php if ($r['comment_text']!==''): ?><p><?= e($r['comment_text']) ?></p><?php endif; ?></div>
      <?php endforeach; ?>
    </div>
    <form method="post" class="ir-form" action="<?= e(url($uri)) ?>">
      <?= csrf_field() ?><input type="hidden" name="key" value="<?= e($key) ?>"><input type="hidden" name="revision" value="<?= (int)($own['revision']??0) ?>">
      <label class="ir-like"><input type="checkbox" name="liked" value="1" <?= !empty($own['liked'])?'checked':'' ?>><span>♥ <?= te('Patinka') ?></span></label>
      <details <?= !empty($own['comment_text'])?'open':'' ?>><summary><?= te('Mano komentaras') ?></summary>
        <textarea name="note" rows="3" maxlength="1200" aria-label="<?= te('Mano komentaras') ?>"><?= e((string)($own['comment_text']??'')) ?></textarea>
      </details>
      <button type="submit" class="btn btn-ghost btn-sm"><?= te('Išsaugoti') ?></button>
      <small role="status" aria-live="polite"></small>
    </form>
    <?php
}
page_start(t('36 idėjos ir gidas'),['admin'=>true]);
?>
<link rel="stylesheet" href="<?= e(asset_url('assets/idejos.css')) ?>">
<div class="ir" data-ok="<?= te('Išsaugota.') ?>" data-conflict="<?= te('Kitur jau išsaugota naujesnė versija. Nukopijuokite pastabą ir atnaujinkite puslapį.') ?>" data-error="<?= te('Nepavyko išsaugoti. Bandykite dar kartą.') ?>" data-dirty="<?= te('Dar neišsaugota') ?>">
  <a class="small" href="<?= url('admin/parengtis.php') ?>">← <?= te('Klubo paruošimas') ?></a>
  <div class="ir-top">
    <div><span class="ir-kicker"><?= te('Tik administratoriams') ?></span>
      <h1><?= $guide?te('Klubo gidas'):te('36 idėjos klubui') ?></h1></div>
    <p><?= te('Kiekvienas žymite atskirai. Atnaujinę puslapį matysite ir kitų administratorių nuomones. Nerašykite narių duomenų.') ?></p>
  </div>
  <nav class="ir-tabs">
    <a href="<?= url('admin/idejos.php') ?>" <?= !$guide?'aria-current="page"':'' ?>><?= te('Idėjos') ?> · 36</a>
    <a href="<?= url('admin/idejos.php?gidas=1') ?>" <?= $guide?'aria-current="page"':'' ?>><?= te('Gidas') ?> · 4</a>
  </nav>
  <?php if ($guide): ?>
    <nav class="ir-toc"><?php foreach ($book['guide'] as [$id,$title]): ?><a href="#<?= e($id) ?>"><?= e($title) ?></a><?php endforeach; ?></nav>
    <?php foreach ($book['guide'] as [$key,$title,$intro,$steps,$links,$images]): ?>
      <article class="panel card ir-card" lang="lt" id="<?= e($key) ?>"><h2><small><?= e(substr($key,1)) ?></small> <?= e($title) ?></h2>
        <p><?= e($intro) ?></p><ol><?php foreach ($steps as $step): ?><li><?= e($step) ?></li><?php endforeach; ?></ol>
        <div class="ir-toc"><?php foreach ($links as $txt=>$target): ?><a href="<?= e(url($target)) ?>"><?= e($txt) ?> ↗</a><?php endforeach; ?></div>
        <?php foreach ($images as $pk=>$alt): $photo=url('admin/idejos.php?foto='.$pk); ?>
          <details class="ir-photo"><summary><?= e($alt) ?></summary>
            <a href="<?= e($photo) ?>" target="_blank" rel="noopener"><img src="<?= e($photo) ?>" loading="lazy" alt="<?= e($alt) ?>" width="1440" height="900">Padidinti ↗</a>
          </details>
        <?php endforeach; ?>
        <?php idea_review($key,$marks[$key]??[],$aid,$uri); ?>
      </article>
    <?php endforeach; ?>
  <?php else: ?>
    <div class="ir-options" hidden>
      <select aria-label="<?= te('Skyrius') ?>" id="ir-group"><option value=""><?= te('Visos temos') ?></option>
        <?php foreach ($book['groups'] as $i=>$group): ?><option value="<?= $i ?>"><?= e($group[0]) ?></option><?php endforeach; ?>
      </select>
      <select aria-label="<?= te('Filtras') ?>" id="ir-filter">
        <option value=""><?= te('Visos idėjos') ?></option><option value="mine"><?= te('Man patinka') ?></option>
        <option value="both"><?= te('Patinka ir kitiems') ?></option><option value="other"><?= te('Kitų pasirinkimai') ?></option>
        <option value="notes"><?= te('Su komentarais') ?></option><option value="first"><?= te('Pirmiausia') ?></option>
        <option value="quick"><?= te('Nedideli darbai') ?></option>
      </select>
      <output id="ir-total"></output>
      <button type="button" class="btn btn-ghost btn-sm" id="ir-txt"><?= te('Atsisiųsti sąrašą') ?></button>
    </div>
    <p id="ir-empty" hidden><?= te('Šiame filtre dar nėra idėjų.') ?></p>
    <?php foreach ($book['groups'] as $i=>[$title,$intro,$items]): ?>
      <section data-group="<?= $i ?>" lang="lt"><h2><?= e($title) ?></h2><p><?= e($intro) ?></p>
      <div class="ir-grid">
      <?php foreach ($items as [$key,$name,$priority,$effort,$description,$need]):
          $people = $marks[$key]??[]; $others=$people; unset($others[$aid]); ?>
        <article class="panel card ir-card" id="<?= e($key) ?>" data-first="<?= (int)($priority===1) ?>" data-quick="<?= (int)($effort===1) ?>"
          data-votes="<?= array_sum(array_column($others,'liked')) ?>" data-notes="<?= count(array_filter($others,fn($r)=>$r['comment_text']!=='')) ?>">
          <span class="ir-kicker"><?= e(['','Pirmiausia','Vėliau','Ateičiai'][$priority]) ?> · <?= e(['','Nedidelis darbas','Vidutinis darbas','Didesnis projektas'][$effort]) ?></span>
          <h3><small><?= e(substr($key,1)) ?></small> <?= e($name) ?></h3>
          <p><?= e($description) ?></p><p class="ir-need"><b>Ko reikia iš jūsų</b> <?= e($need) ?></p>
          <?php idea_review($key,$people,$aid,$uri); ?>
        </article>
      <?php endforeach; ?>
      </div></section>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<script src="<?= e(asset_url('assets/idejos.js')) ?>" defer></script>
<?php page_end(); ?>
