(function () {
  'use strict';

  var M = window.MODEL;
  var state = { caseIndex: 0, evidence: {}, age: null, sex: null, revealed: false };

  var labelName = {};
  var featureName = {};
  M.labels.forEach(function (item) { labelName[item.key] = item.name; });
  M.features.forEach(function (item) { featureName[item.key] = item.name; });

  function $(id) { return document.getElementById(id); }

  function init() {
    fillSelects();
    renderCases();
    loadCase(0, true);
    bind();
  }

  function fillSelects() {
    var age = $('ageSelect');
    age.innerHTML = '<option value="">不知道</option>' + M.ageValues.map(function (v) {
      return '<option value="' + v + '">' + v + '</option>';
    }).join('');
    var sex = $('sexSelect');
    sex.innerHTML = '<option value="">不知道</option>' + M.sexValues.map(function (v) {
      return '<option value="' + v + '">' + v + '</option>';
    }).join('');
  }

  function bind() {
    $('randomBtn').addEventListener('click', function () {
      var next = Math.floor(Math.random() * M.cases.length);
      loadCase(next, true);
    });
    $('showBtn').addEventListener('click', function () {
      state.revealed = !state.revealed;
      updateTruth();
    });
    $('clearBtn').addEventListener('click', function () {
      M.features.forEach(function (f) { state.evidence[f.key] = undefined; });
      state.age = null;
      state.sex = null;
      state.revealed = false;
      $('ageSelect').value = '';
      $('sexSelect').value = '';
      renderAll();
    });
    $('fullBtn').addEventListener('click', function () {
      loadCase(state.caseIndex, true);
    });
    $('exportBtn').addEventListener('click', exportJSON);
    $('ageSelect').addEventListener('change', function (e) {
      state.age = e.target.value || null;
      state.revealed = false;
      renderAll();
    });
    $('sexSelect').addEventListener('change', function (e) {
      state.sex = e.target.value || null;
      state.revealed = false;
      renderAll();
    });
  }

  function loadCase(index, full) {
    state.caseIndex = index;
    var row = M.cases[index];
    state.evidence = {};
    M.features.forEach(function (f) {
      state.evidence[f.key] = full ? row.x[f.key] : undefined;
    });
    state.age = full ? row.x.age : null;
    state.sex = full ? row.x.sex : null;
    state.revealed = false;
    $('ageSelect').value = state.age || '';
    $('sexSelect').value = state.sex || '';
    renderAll();
  }

  function renderAll() {
    renderCases();
    renderEvidence();
    renderPosterior();
    renderTree();
    updateTruth();
    updateCounts();
  }

  function renderCases() {
    var box = $('caseList');
    box.innerHTML = '';
    M.cases.forEach(function (row, index) {
      var button = document.createElement('button');
      button.className = 'case-item' + (index === state.caseIndex ? ' active' : '');
      button.innerHTML = '<span><strong>病例 ' + String(index + 1).padStart(2, '0') + '</strong><small>' + row.id + '</small></span><small>测试集</small>';
      button.addEventListener('click', function () { loadCase(index, true); });
      box.appendChild(button);
    });
    $('caseCount').textContent = M.cases.length + ' 例';
  }

  function renderEvidence() {
    var box = $('evidenceGrid');
    box.innerHTML = '';
    M.features.forEach(function (f) {
      var value = state.evidence[f.key];
      var button = document.createElement('button');
      button.className = 'evidence ' + (value === undefined ? 'unknown' : value === 1 ? 'yes' : 'no');
      button.innerHTML = '<span>' + f.name + '</span><b>' + (value === undefined ? '不知道' : value === 1 ? '是' : '否') + '</b>';
      button.addEventListener('click', function () {
        if (value === undefined) state.evidence[f.key] = 1;
        else if (value === 1) state.evidence[f.key] = 0;
        else state.evidence[f.key] = undefined;
        state.revealed = false;
        renderAll();
      });
      box.appendChild(button);
    });
  }

  function updateCounts() {
    var observed = M.features.filter(function (f) {
      var v = state.evidence[f.key];
      return v === 0 || v === 1;
    }).length;
    $('evidenceCount').textContent = '已观测 ' + observed + ' / ' + M.features.length;
  }

  function inferBN() {
    var scores = {};
    M.labels.forEach(function (label) {
      var score = M.priors[label.key];
      M.features.forEach(function (f) {
        var value = state.evidence[f.key];
        if (value === 0 || value === 1) score *= M.cpt[f.key][label.key][String(value)];
      });
      scores[label.key] = score;
    });
    var total = Object.keys(scores).reduce(function (sum, key) { return sum + scores[key]; }, 0);
    if (!total) {
      M.labels.forEach(function (label) { scores[label.key] = 1 / M.labels.length; });
      total = 1;
    }
    var rows = M.labels.map(function (label) {
      return { key: label.key, name: label.name, p: scores[label.key] / total };
    });
    rows.sort(function (a, b) { return b.p - a.p; });
    return rows;
  }

  function renderPosterior() {
    var rows = inferBN();
    var box = $('posterior');
    box.innerHTML = '';
    rows.forEach(function (row) {
      var wrapper = document.createElement('div');
      wrapper.className = 'posterior-row';
      wrapper.innerHTML = '<div><div class="name">' + row.name + '</div><div class="bar"><i style="width:' + (row.p * 100).toFixed(2) + '%"></i></div></div><div class="pct">' + (row.p * 100).toFixed(1) + '%</div>';
      box.appendChild(wrapper);
    });
    $('bnStatus').textContent = rows[0].name + ' ' + (rows[0].p * 100).toFixed(1) + '%';
  }

  function valueText(feature, value) {
    if (feature === 'age' || feature === 'sex') return value === null || value === undefined ? '不知道' : value;
    if (value === undefined || value === null) return '不知道';
    return value === 1 ? '是' : '否';
  }

  function treePredict() {
    var node = M.tree;
    var path = [];
    var guard = 0;
    while (node.children && guard++ < 50) {
      var feature = node.feature;
      var value = feature === 'age' ? state.age : feature === 'sex' ? state.sex : state.evidence[feature];
      var child = (value === undefined || value === null) ? undefined : node.children[value];
      path.push({ feature: feature, value: value, fallback: !child });
      if (!child) break;
      node = child;
    }
    var counts = node.counts || {};
    var total = node.n || 1;
    var confidence = counts[node.label] ? counts[node.label] / total : 0;
    return { label: node.label, path: path, confidence: confidence, n: total, counts: counts };
  }

  function renderTree() {
    var result = treePredict();
    var box = $('treePath');
    box.innerHTML = '';
    if (!result.path.length) {
      box.innerHTML = '<div class="tree-step"><span class="index">根</span><span>根节点直接判定：' + labelName[result.label] + '</span></div>';
    } else {
      result.path.forEach(function (step, index) {
        var line = document.createElement('div');
        line.className = 'tree-step' + (step.fallback ? ' fallback' : '');
        line.innerHTML = '<span class="index">' + (index + 1) + '</span><span>' + featureName[step.feature] + ' = ' + valueText(step.feature, step.value) + (step.fallback ? '（未知，回退到当前节点多数类）' : '') + '</span>';
        box.appendChild(line);
      });
    }
    $('treeResult').textContent = '预测：' + labelName[result.label] + '；置信度 ' + (result.confidence * 100).toFixed(1) + '%；叶节点样本 ' + result.n;
    $('treeStatus').textContent = labelName[result.label];
  }

  function updateTruth() {
    var row = M.cases[state.caseIndex];
    $('truth').textContent = state.revealed ? '真实标签：' + labelName[row.label] : '真实标签：点击“显示答案”';
  }

  function exportJSON() {
    var rows = inferBN();
    var tree = treePredict();
    var payload = {
      case: M.cases[state.caseIndex].id,
      evidence: state.evidence,
      age: state.age,
      sex: state.sex,
      posterior: rows,
      tree: {
        label: tree.label,
        labelName: labelName[tree.label],
        confidence: tree.confidence,
        path: tree.path
      }
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'diagnosis-' + M.cases[state.caseIndex].id + '.json';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  init();
})();
