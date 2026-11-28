/* ============================================================
   아키네이터의 비밀 – 프로젝트 데이터 모으기
   활동지 1~8에 저장된 내 기록을 읽어 문서·포스터에 쓰기 좋게 정리
   ============================================================ */
(function () {
  'use strict';
  const A = window.AKN;
  const s = v => (v == null ? '' : String(v).trim());
  const n = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : null; };
  const r1 = (v, d = 1) => v == null || !isFinite(v) ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d);

  /* 동적 표 읽기 (빈 줄은 뺌) */
  function rows(d, key, ncol, min) {
    const cnt = parseInt(d['#' + key], 10) || min || 0, out = [];
    for (let i = 0; i < cnt; i++) {
      const r = []; for (let c = 0; c < ncol; c++) r.push(s(d[`${key}.${i}.${c}`]));
      if (r.some(x => x)) out.push(r);
    }
    return out;
  }

  function load() { const D = {}; for (let i = 1; i <= 8; i++) D[i] = A.LS.get(A.wsKey(i), {}) || {}; return D; }

  /* 다른 기기에서 제출한 내 기록을 모두 이 기기로 가져오기 */
  async function pullAll() {
    const u = A.user(); if (!u) return { n: 0 };
    let got = 0, fail = 0;
    for (let i = 1; i <= 8; i++) {
      const res = await A.api({ action: 'latest', cls: u.cls, grp: u.grp, ws: i, num: u.num });
      if (!res || !res.ok) { fail++; continue; }
      if (!res.row) continue;
      try { const data = JSON.parse(res.row['내용']) || {}; A.LS.set(A.wsKey(i), data); got++; } catch (e) { fail++; }
    }
    return { n: got, fail };
  }

  /* 결정 트리 (활동지 4) */
  function treeInfo(d4) {
    const AN = window.AKN_ANIMALS; if (!AN) return null;
    let t = null; try { t = JSON.parse(d4.tree || 'null'); } catch (e) { t = null; }
    if (!t || t.f < 0 || !t.y) return null;
    const F = AN.features, tv = (a, f) => AN.table[a][f];
    const sp = c => F.map((f, i) => { const y = c.filter(a => tv(a, i)).length; return { y, n: c.length - y }; }).filter(x => x.y > 0 && x.n > 0);
    const dep = {}; let complete = true;
    (function walk(nd, k) {
      if (nd.f >= 0 && nd.y) { walk(nd.y, k + 1); walk(nd.n, k + 1); return; }
      if (nd.c.length > 1 && sp(nd.c).length) complete = false;
      const m = nd.c.length; nd.c.forEach((a, i) => { dep[a] = m === 1 ? k : (i < m - 1 ? k + i + 1 : k + m - 1); });
    })(t, 0);
    const vals = AN.names.map(a => dep[a]); const sum = vals.reduce((x, y) => x + y, 0); const mx = Math.max(...vals);
    return { t, F, first: F[t.f], y: t.y.c.length, n: t.n.c.length, sum, avg: r1(sum / 16, 2), max: mx, complete,
      second: [t.y.f >= 0 && t.y.y ? F[t.y.f] : '', t.n.f >= 0 && t.n.y ? F[t.n.f] : ''] };
  }

  /* 사용자 테스트 (활동지 7) */
  function testStats(list, ia, ib, iq) {
    const rs = list.filter(r => r[ia] && r[ib]);
    const hit = rs.filter(r => r[ia].replace(/\s/g, '') === r[ib].replace(/\s/g, '')).length;
    const qs = rs.map(r => n(r[iq])).filter(x => x != null);
    return { n: rs.length, hit, rate: rs.length ? r1(hit / rs.length * 100, 1) : null, avgq: qs.length ? r1(qs.reduce((a, b) => a + b, 0) / qs.length, 2) : null, wrong: rs.filter(r => r[ia].replace(/\s/g, '') !== r[ib].replace(/\s/g, '')) };
  }

  function build() {
    const D = load(), u = A.user() || {};
    const d1 = D[1], d2 = D[2], d3 = D[3], d4 = D[4], d5 = D[5], d6 = D[6], d7 = D[7], d8 = D[8];
    const P = { D, user: u, name: A.getName(u), who: A.who(u) };

    // 1차시
    const STR = ['순서대로', '아무 수나', '우리 방법'];
    P.games = STR.map((st, i) => ({ st, seq: s(d1['seq' + i]), cnt: s(d1['cnt' + i]) }));
    P.gmin = s(d1.g_min); P.gmax = s(d1.g_max); P.clean = s(d1.clean_how);
    const st = [1, 2, 3, 4, 5, 6].map(i => s(d1['st' + i]));
    P.stParts = st;
    P.problem = st.some(x => x) ? `우리는 ${st[0] || '(누가)'} ${st[1] || '(어떤 상황)'}에서 많은 후보 중 원하는 것을 찾을 때 ${st[2] || '(어떤 불편)'}을 겪는다는 것을 데이터 ${st[3] || '(근거)'}로 확인했다. 적은 질문으로 반드시 찾는 방법이 있다면 ${st[4] || '(누구)'}에게 ${st[5] || '(어떤 도움)'}이 된다.` : '';
    P.exit1 = s(d1.exit);

    // 2차시
    P.gq = rows(d2, 'gq', 3, 4);
    const fh = Array.from({ length: 8 }, (_, c) => s(d2['fh' + c]));
    const AN = window.AKN_ANIMALS;
    P.ft = { heads: fh, names: AN ? AN.names : [], cells: (AN ? AN.names : []).map((_, r) => fh.map((__, c) => s(d2[`ft.${r}.${c}`]))) };
    P.ftFilled = P.ft.cells.some(r => r.some(x => x));
    P.promise = s(d2.promise);
    P.ipo = { in: s(d2.ipo_in), proc: s(d2.ipo_proc), out: s(d2.ipo_out) };
    P.topic = s(d2.topic) === '기타' ? (s(d2.topic_etc) || '기타') : s(d2.topic);
    P.candN = s(d2.cand_n); P.cands = s(d2.cands);
    P.plan = rows(d2, 'plan', 4, 4);
    P.ai2 = rows(d2, 'ai', 5, 3);
    P.exit2 = s(d2.exit);

    // 3차시
    P.champ = [0, 1, 2].map(i => ({ seq: s(d3['seq' + i]), cnt: s(d3['cnt' + i]), range: i < 2 ? '1~30' : '1~100' }));
    P.best = [0, 1, 2, 3, 4].map(i => s(d3['best' + i])).filter(x => x);
    P.common = s(d3.common); P.mid = s(d3.mid); P.nextmin = s(d3.nextmin); P.nextmax = s(d3.nextmax);
    P.algoName = s(d3.name); P.meaning = s(d3.meaning);
    P.pseudo = [1, 2, 3, 4, 5, 6].map(i => s(d3['p' + i]));
    P.hc = [1, 30, 22].map((k, i) => ({ k, a: s(d3[`hc${i}a`]), b: s(d3[`hc${i}b`]), c: s(d3[`hc${i}c`]) }));
    P.hcOther = s(d3.other);
    P.exit3 = [s(d3.exit1), s(d3.exit2)];

    // 4차시
    P.eff = [0, 1, 2].map(i => [10, 20, 60, 100].map(m => s(d4[`e${i}_${m}_max`])));
    P.interp = [1, 2, 3, 4, 5].map(i => s(d4['i' + i]));
    P.cond = [1, 2, 3, 4].map(i => s(d4['c' + i]));
    P.tree = treeInfo(d4);
    P.aiClaim = { claim: s(d4.a1), calc: s(d4.a2), judge: s(d4.a3), why: s(d4.a4) };
    P.exit4 = [s(d4.exit1), s(d4.exit2)];

    // 5차시
    const CODE = ['최소 ← 1, 최대 ← 30, 횟수 ← 0', '최소 ≤ 최대인 동안 반복', '가운데 ← (최소+최대)÷2, 소수점 이하 버림', '횟수 ← 횟수+1', '가운데 수를 묻고 대답 듣기', '업이면 최소 ← 가운데+1', '다운이면 최대 ← 가운데−1', '정답이면 횟수를 말하고 끝'];
    P.map5 = CODE.map((c, i) => ({ code: c, block: s(d5['m' + i]), pkg: s(d5['mp' + i]) })).filter(x => x.block || x.pkg);
    P.hard = s(d5.hard); P.hardHow = s(d5.hard_how);
    P.diff = s(d5.diff); P.fixed = s(d5.fixed);
    P.guard = { cond: s(d5.q3a), say: s(d5.q3b), then: s(d5.q3c), pos: s(d5.q4) === '기타' ? s(d5.q4etc) : s(d5.q4), why: s(d5.q2) };
    P.fn = { name: s(d5.fn_name), body: s(d5.fn_body), call: s(d5.fn_call), good: s(d5.fn_good) };
    P.x = { seq: s(d5.x_seq), what: s(d5.x_what) };
    P.exit5 = [s(d5.exit1), s(d5.exit2)];

    // 6차시
    P.lists = rows(d6, 'ls', 3, 6);
    P.ordA = [0, 1, 2, 3, 4].map(i => s(d6['ordA' + i])).filter(x => x);
    P.ordB = [0, 1, 2, 3, 4].map(i => s(d6['ordB' + i])).filter(x => x);
    P.cmp = rows(d6, 'cmp', 3, 8);
    const avgOf = c => { const v = P.cmp.map(r => n(r[c])).filter(x => x != null); return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length, 2) : null; };
    const maxOf = c => { const v = P.cmp.map(r => n(r[c])).filter(x => x != null); return v.length ? Math.max(...v) : null; };
    P.avgA = avgOf(1); P.avgB = avgOf(2); P.maxA = maxOf(1); P.maxB = maxOf(2);
    P.better = s(d6.better); P.betterWhy = s(d6.better_why);
    P.left = s(d6.left); P.leftQ = s(d6.left_q);
    P.bugs = rows(d6, 'bug', 3, 3);
    P.exit6 = [s(d6.exit1), s(d6.exit2)];

    // 7차시
    P.qs = [0, 1, 2, 3, 4].map(i => s(d7['qn' + i]));
    P.log = rows(d7, 'lg', 9, 12);
    P.t1 = testStats(P.log, 0, 6, 8);
    P.re = rows(d7, 're', 4, 5);
    P.t2 = testStats(P.re, 0, 1, 3);
    P.hesitate = s(d7.hesitate); P.weak = s(d7.weak);
    P.wrongWhy = P.log.map((r, i) => r).length ? (function () {
      const out = []; const cnt = parseInt(d7['#lg'], 10) || 12;
      for (let i = 0; i < cnt; i++) {
        const a = s(d7[`lg.${i}.0`]), b = s(d7[`lg.${i}.6`]); if (!a || !b || a.replace(/\s/g, '') === b.replace(/\s/g, '')) continue;
        const causes = ['애매한 질문', '사용자가 몰랐음', '특징 부족', '프로그램 오류'].filter(c => d7[`wc${i}.${c}`]);
        out.push({ t: i + 1, a, b, q: s(d7['wq' + i]), causes: causes.join(', ') });
      }
      return out;
    })() : [];
    P.td = [s(d7.td1), s(d7.td2)];
    P.ai7 = rows(d7, 'ai', 5, 2);
    P.why7 = [s(d7.w1), s(d7.w2), s(d7.w3)];
    const IM = ['애매한 질문 바꾸기', '후보 0개일 때 안내 넣기', '특징 질문 더하기', 'AI 학습 데이터 보강하기'];
    P.improve = IM.map((t, i) => ({ t, on: !!d7['im' + i], txt: s(d7[`im${i}t`]) })).filter(x => x.on || x.txt);
    P.exit7 = [s(d7.exit1), s(d7.exit2)];

    // 8차시
    P.pres = [1, 2, 3, 4, 5].map(i => s(d8['p' + i]));
    P.ev = { avg: s(d8.ev_avg), r1: s(d8.ev_r1), r2: s(d8.ev_r2) };
    P.demo = s(d8.demo);
    const LIFE = ['사전에서 단어 찾기', '도서관 청구 기호', '분리배출 안내', '병원 문진표', ''];
    P.life = LIFE.map((l, i) => ({ name: l || s(d8[`l${i}n`]), what: s(d8[`l${i}a`]), how: s(d8[`l${i}b`]), m: s(d8[`l${i}m`]) })).filter(x => x.name && (x.what || x.how || x.m));
    P.careful = s(d8.careful);
    P.ethics = [s(d8.e1), s(d8.e2), s(d8.e3)];
    const BIAS = ['“여자인가요?”', '“잘생겼나요?”', '“살기 좋은 곳인가요?”'];
    P.bias = BIAS.map((b, i) => ({ q: b, prob: s(d8[`b${i}a`]), fix: s(d8[`b${i}b`]) })).filter(x => x.prob || x.fix);
    P.ourfix = s(d8.ourfix);
    const ST = ['문제 발견', '문제 구조화', '컴퓨팅 설계', '구현', '테스트·개선', '공유·확장'];
    P.refl = ST.map((t, i) => ({ t, good: s(d8[`r${i}a`]), sorry: s(d8[`r${i}b`]) }));
    P.aiuse = s(d8.aiuse);
    P.exit8 = s(d8.exit);

    // 대표 숫자 (8차시 증거 칸이 우선, 없으면 활동지 6·7에서 계산)
    P.num = {
      avg: n(P.ev.avg) != null ? n(P.ev.avg) : (P.avgA != null ? P.avgA : (P.t1.avgq != null ? P.t1.avgq : null)),
      rate1: n(P.ev.r1) != null ? n(P.ev.r1) : P.t1.rate,
      rate2: n(P.ev.r2) != null ? n(P.ev.r2) : P.t2.rate,
      testers: P.t1.n, retesters: P.t2.n
    };
    P.firstQ = P.ordA[0] || (P.tree ? P.tree.first : '');
    return P;
  }

  window.AKN_PROJECT = { build, pullAll, s, n };
})();
