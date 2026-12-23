<?php
require __DIR__ . '/app/bootstrap.php';
$a = require_login();
if (!is_active_account($a)) { redirect('paskyra.php'); }
$members = array_values(array_filter(account_members((int)$a['id']), fn($m) => $m['status'] === 'active'));
$student = learning_member($a,$members,(int)get('m'));
if (!$student) { redirect(can_see_lessons($a) ? 'pamokos.php' : 'paskyra.php'); }
$mid = (int)$student['id'];
$next = next_belt($student['belt_level'] === null ? null : (int)$student['belt_level']);
$exam = member_upcoming_exam($student);
$quizzes = quizzes_for_member($student,member_tags($mid));
$done = requirement_done_ids($mid);
$count = $approved = 0;
$first = null;
foreach ($next ? belt_requirements($next) : [] as $group) {
    foreach ($group as $row) {
        ++$count;
        $state = $done[(int)$row['id']] ?? '';
        if ($state === 'approved') { ++$approved; }
        if (!$first && !$state) { $first = $row; }
    }
}
$examUrl = 'egzaminas.php?m=' . $mid;
$links = [];
if (can_see_lessons($a)) { $links[] = ['book',t('Pamokos'),t('Vaizdo įrašai ir mokymosi medžiaga'),'pamokos.php?m='.$mid]; }
$links[] = ['list',t('Užduotys'),t('Trenerio užduotys ir pastabos'),'uzduotys.php?m='.$mid];
$links[] = ['gi',t('Egzaminas'),t('Reikalavimai ir pasiruošimas'),$examUrl];
$links[] = ['check',t('Testai'),$quizzes ? t('Treniruokis arba laikyk testą') : t('Testų tavo diržui dar nėra.'),$examUrl.'#testai'];
page_start(t('Mokymai'), ['noindex'=>true,'section'=>'pamokos']);
?>
<div class="learn-home">
  <div class="page-head row between">
    <h1 class="styled"><?= te('Mokymai') ?></h1>
    <?php if (count($members)>1): ?>
      <div class="member-tabs">
        <?php foreach ($members as $m): ?>
          <a href="?m=<?= (int)$m['id'] ?>"<?= (int)$m['id']===$mid ? ' class="active" aria-current="page"' : '' ?>><?= e($m['first_name']) ?></a>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
  <div class="learn-next">
    <div>
      <span class="learn-caption"><?= e($student['first_name']) ?> · <?= te('Egzaminas') ?></span>
      <h2><?= $next ? e(t('Kelias iki') . ' ' . BELTS[$next][0] . ' · ' . t(BELTS[$next][1]) . ' ' . t('diržas')) : te('Aukščiausias diržas') ?></h2>
      <?php if ($count): ?>
        <div class="learn-progress"><progress value="<?= $approved ?>" max="<?= $count ?>" aria-label="<?= te('Treneris patvirtino') ?>"></progress>
          <span><?= te('Treneris patvirtino') ?> <?= $approved ?> / <?= $count ?></span></div>
      <?php endif; ?>
    </div>
    <a class="btn" href="<?= e(url($examUrl . ($first ? '#r'.(int)$first['id'] : ''))) ?>"><?= $first ? te('Tęsti pasiruošimą') : te('Egzaminas') ?> <?= icon('arrow-right') ?></a>
  </div>
  <nav class="learn-grid" aria-label="<?= te('Mokymai') ?>">
    <?php foreach ($links as [$ic,$title,$desc,$path]): ?>
      <a class="panel card" href="<?= e(url($path)) ?>">
        <span class="learn-mark"><?= icon($ic) ?></span>
        <span><b><?= e($title) ?></b><small><?= e($desc) ?></small></span><?= icon('arrow-right') ?>
      </a>
    <?php endforeach; ?>
  </nav>
  <div class="club-actions">
    <a class="btn btn-ghost" href="<?= e(url($exam ? $examUrl : 'renginiai.php?tipas=egzaminai')) ?>"><?= icon('calendar') ?>
      <?= $exam ? e(fmt_date($exam['starts_on']) . ' · ' . $exam['title']) : te('Egzaminų kalendorius') ?></a>
  </div>
</div>
<?php page_end();
