// ===== 骨格カード＋バックアップ（Muse追加） =====
// 既存の保存キー（memo_/lb_/bm_/st_/dl）には触れない。新規保存は skel_ のみ。
(function () {
  'use strict';
  var ROTATION = [
    ['koyoho', 'rosai', 'choshu'],
    ['kenpo', 'kokunen', 'kounen'],
    ['roki', 'roan', 'roi'],
    ['shai']
  ];
  var ORDER = ['roki', 'roan', 'rosai', 'koyoho', 'choshu', 'kenpo', 'kokunen', 'kounen', 'roi', 'shai'];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function skelGet(k, fb) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; }
  }
  function skelSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function todayIdx() {
    var d = new Date();
    var day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return ((day % 4) + 4) % 4;
  }

  // 簡易Markdown表示（見出し・箇条書き・太字のみ）
  function mdToHtml(md) {
    var lines = md.split('\n');
    var html = '', inList = false, section = 0;
    function closeList() { if (inList) { html += '</ul>'; inList = false; } }
    lines.forEach(function (line) {
      var t = line.trim();
      if (!t) { closeList(); return; }
      var bold = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); };
      if (t.indexOf('## ') === 0) {
        closeList();
        section++;
        html += '<div class="skel-layer"><div class="skel-layer-head">' +
          '<span>' + bold(t.slice(3)) + '</span>' +
          '<button class="skel-weak-btn" data-sec="' + section + '">弱い</button></div>' +
          '<div class="skel-layer-body skel-blur" data-sec="' + section + '">';
        html += '</div></div>';
        // 本文は次の行からこの層に入れるため、開いたままにする代わりに
        // 実装を単純化し、層本文は data 属性ではなく直後の兄弟として扱う
        html = html.replace('<div class="skel-layer-body skel-blur" data-sec="' + section + '"></div></div>',
          '<div class="skel-layer-body skel-blur" data-sec="' + section + '">');
        html += '<!--SEC' + section + '-->';
        return;
      }
      if (t.indexOf('# ') === 0) { closeList(); html += '<h2 class="skel-title">' + bold(t.slice(2)) + '</h2>'; return; }
      if (t.indexOf('### ') === 0) { closeList(); html += '<h4>' + bold(t.slice(4)) + '</h4>'; return; }
      if (t.indexOf('- ') === 0) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += '<li>' + bold(t.slice(2)) + '</li>';
        return;
      }
      closeList();
      html += '<p>' + bold(t) + '</p>';
    });
    closeList();
    return html;
  }

  // 層ごとに本文を包み直す（## 見出し単位で分割してから変換）
  function renderSubject(key) {
    var item = SKELETON_DATA[key];
    if (!item) return '';
    var parts = item.md.split(/\n(?=## )/);
    var weak = skelGet('skel_weak', {})[key] || [];
    var html = '';
    parts.forEach(function (part, i) {
      var lines = part.split('\n');
      var head = lines[0].replace(/^#+\s*/, '');
      var body = lines.slice(1).join('\n');
      if (i === 0) {
        html += '<div class="skel-intro">' + mdToHtml(part) + '</div>';
        return;
      }
      var isWeak = weak.indexOf(i) >= 0;
      html += '<div class="skel-layer">' +
        '<div class="skel-layer-head"><span>' + esc(head) + '</span>' +
        '<button class="skel-weak-btn' + (isWeak ? ' on' : '') + '" data-key="' + key + '" data-sec="' + i + '">' +
        (isWeak ? '弱い ✓' : '弱い') + '</button></div>' +
        '<div class="skel-layer-body skel-blur">' + mdToHtml(body) + '</div></div>';
    });
    return html;
  }

  var overlay = null;
  function openSkeleton(key) {
    closeSkeleton();
    overlay = document.createElement('div');
    overlay.className = 'skel-overlay';
    var tabs = ORDER.map(function (k) {
      return '<button class="skel-tab' + (k === key ? ' active' : '') + '" data-key="' + k + '">' +
        esc(SKELETON_DATA[k].title.replace('労働者災害補償保険法', '労災').replace('労働保険料徴収法', '徴収')
          .replace('労働安全衛生法', '安衛').replace('労働基準法', '労基').replace('雇用保険法', '雇用')
          .replace('健康保険法', '健保').replace('国民年金法', '国年').replace('厚生年金保険法', '厚年')
          .replace('労働一般常識', '労一').replace('社会保険一般常識', '社一')) + '</button>';
    }).join('');
    overlay.innerHTML =
      '<div class="skel-panel">' +
      '<div class="skel-top"><span>骨格カード</span>' +
      '<button class="skel-close">閉じる</button></div>' +
      '<div class="skel-tabs">' + tabs + '</div>' +
      '<div class="skel-actions"><button class="skel-reveal">全部開く／隠す</button>' +
      '<span class="skel-hint">まず7層と柱を思い出してから、層をタップして開く</span></div>' +
      '<div class="skel-body">' + renderSubject(key) + '</div></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.skel-close').onclick = closeSkeleton;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSkeleton(); });
    overlay.querySelectorAll('.skel-tab').forEach(function (b) {
      b.onclick = function () { openSkeleton(b.dataset.key); };
    });
    overlay.querySelector('.skel-reveal').onclick = function () {
      var bodies = overlay.querySelectorAll('.skel-layer-body');
      var anyBlur = Array.prototype.some.call(bodies, function (el) { return el.classList.contains('skel-blur'); });
      bodies.forEach(function (el) { el.classList.toggle('skel-blur', !anyBlur); });
    };
    overlay.querySelectorAll('.skel-layer-body').forEach(function (el) {
      el.onclick = function () { el.classList.remove('skel-blur'); };
    });
    overlay.querySelectorAll('.skel-weak-btn').forEach(function (b) {
      b.onclick = function () {
        var all = skelGet('skel_weak', {});
        var arr = all[b.dataset.key] || [];
        var sec = Number(b.dataset.sec);
        var i = arr.indexOf(sec);
        if (i >= 0) arr.splice(i, 1); else arr.push(sec);
        all[b.dataset.key] = arr;
        skelSet('skel_weak', all);
        b.classList.toggle('on', i < 0);
        b.textContent = i < 0 ? '弱い ✓' : '弱い';
      };
    });
  }
  function closeSkeleton() {
    if (overlay) { overlay.remove(); overlay = null; }
  }

  // ===== バックアップ（書き出し／復元） =====
  function collectBackup() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^(memo_|lb_|bm_|st_|skel_)/.test(k) || k === 'dl') {
        data[k] = localStorage.getItem(k);
      }
    }
    return { app: 'sharoushi-one-question', version: 1, exportedAt: new Date().toISOString(), data: data };
  }
  function exportBackup() {
    var blob = new Blob([JSON.stringify(collectBackup(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    a.href = URL.createObjectURL(blob);
    a.download = 'sharoushi-backup-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  function importBackup(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (!parsed || parsed.app !== 'sharoushi-one-question' || !parsed.data) {
          alert('このファイルはこのアプリのバックアップではないようです。');
          return;
        }
        var keys = Object.keys(parsed.data).filter(function (k) {
          return /^(memo_|lb_|bm_|st_|skel_)/.test(k) || k === 'dl';
        });
        if (!confirm(keys.length + '件のデータを復元します。今のメモ・記録は上書きされます。よろしいですか？')) return;
        keys.forEach(function (k) { localStorage.setItem(k, parsed.data[k]); });
        alert('復元しました。画面を再読み込みします。');
        location.reload();
      } catch (e) {
        alert('読み込みに失敗しました。ファイルを確認してください。');
      }
    };
    reader.readAsText(file);
  }

  // ===== ホーム画面への追加 =====
  function injectHome() {
    var home = document.getElementById('home-view');
    if (!home || document.getElementById('skel-home')) return;
    var today = ROTATION[todayIdx()];
    var names = today.map(function (k) { return SKELETON_DATA[k].title; }).join('・');
    var box = document.createElement('div');
    box.id = 'skel-home';
    box.className = 'skel-home';
    box.innerHTML =
      '<div class="skel-home-title">骨格カード（維持ローテーション）</div>' +
      '<div class="skel-home-today">今日の' + today.length + '科目：' + esc(names) + '（各2分、柱だけ思い出す）</div>' +
      '<div class="skel-home-btns">' +
      today.map(function (k) {
        return '<button class="skel-home-btn" data-key="' + k + '">' + esc(SKELETON_DATA[k].title) + '</button>';
      }).join('') +
      '<button class="skel-home-btn skel-home-all" data-key="roki">全科目</button></div>' +
      '<div class="skel-backup">' +
      '<button class="link-btn" id="skel-export">メモ・記録をバックアップ（書き出し）</button>' +
      '<label class="link-btn skel-import-label">復元<input type="file" id="skel-import" accept="application/json" hidden></label>' +
      '</div>';
    var footer = home.querySelector('.home-footer');
    home.insertBefore(box, footer || null);
    box.querySelectorAll('.skel-home-btn').forEach(function (b) {
      b.onclick = function () { openSkeleton(b.dataset.key); };
    });
    box.querySelector('#skel-export').onclick = exportBackup;
    box.querySelector('#skel-import').onchange = function (e) {
      if (e.target.files[0]) importBackup(e.target.files[0]);
    };
  }

  document.addEventListener('DOMContentLoaded', injectHome);
  if (document.readyState !== 'loading') injectHome();
})();
