const B={hq:{n:'مقر فرماندهی',c:300},mine:{n:'معدن طلا',c:100,g:20},barracks:{n:'پادگان',c:150,a:10},wall:{n:'دیوار',c:80,d:8},aa:{n:'برج پدافند',c:200,d:15},missile:{n:'موشک‌انداز',c:400,a:25,d:10}};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
const E=m=>J({e:m},400);
const hq=p=>p.b.find(x=>x.t=='hq').l,cap=p=>1000*hq(p);
const sum=(p,k)=>p.b.reduce((s,x)=>s+(B[x.t][k]||0)*x.l,0);
const inc=(p,c)=>sum(p,'g')*c.rate;
const tick=(p,c)=>{const n=Date.now(),dt=Math.min((n-p.t)/1000,43200);p.t=n;p.gold=Math.max(p.gold,Math.min(p.gold+inc(p,c)*dt/60,cap(p)))};
const view=(p,c)=>({id:p.id,name:p.name,clan:p.clan,gold:p.gold,tr:p.tr,b:p.b,cap:cap(p),inc:inc(p,c),max:4+3*hq(p),msg:c.msg,B,cost:c.cost});

export class Game {
  constructor(s, env) { this.s = s; this.env = env; }
  async fetch(req) {
    const S = this.s.storage, p = new URL(req.url).pathname.slice(5);
    const b = req.method == 'POST' ? await req.json().catch(() => ({})) : {};
    const c = { rate: 1, cost: 1, msg: '', ...(await S.get('cfg')) };
    const put = q => S.put('p:' + q.id, q);
    const all = async () => [...(await S.list({ prefix: 'p:' })).values()];

    if (p == 'top') {
      const a = await all(), cl = {};
      a.forEach(x => cl[x.clan] = (cl[x.clan] || 0) + x.tr);
      return J({ players: a.sort((x, y) => y.tr - x.tr).slice(0, 10).map(x => ({ name: x.name, clan: x.clan, tr: x.tr })), clans: Object.entries(cl).sort((x, y) => y[1] - x[1]).slice(0, 10) });
    }
    if (p.startsWith('admin/')) {
      if (req.headers.get('x-admin') != (this.env.ADMIN_PASSWORD || 'admin123')) return J({ e: 'رمز اشتباه است' }, 401);
      const k = p.slice(6);
      if (k == 'list') return J({ cfg: c, players: (await all()).map(x => ({ id: x.id, name: x.name, clan: x.clan, gold: Math.floor(x.gold), tr: x.tr, n: x.b.length, banned: !!x.banned })) });
      if (k == 'cfg') { await S.put('cfg', { rate: +b.rate || 1, cost: +b.cost || 1, msg: String(b.msg || '').slice(0, 120) }); return J({ ok: 1 }); }
      const q = await S.get('p:' + b.id); if (!q) return E('بازیکن پیدا نشد');
      if (k == 'del') { await S.delete('p:' + q.id); return J({ ok: 1 }); }
      if (k == 'give') q.gold += +b.gold || 0;
      if (k == 'ban') q.banned = !q.banned;
      await put(q); return J({ ok: 1 });
    }
    if (p == 'register') {
      const name = String(b.name || '').trim().slice(0, 16), clan = String(b.clan || '').trim().slice(0, 16);
      if (!name || !clan) return E('نام و قبیله را بنویسید');
      const id = crypto.randomUUID().slice(0, 8);
      const q = { id, token: crypto.randomUUID(), name, clan, gold: 500, tr: 0, t: Date.now(), raid: 0, nid: 10, b: [{ id: 1, t: 'hq', l: 1, x: 4, z: 4 }, { id: 2, t: 'mine', l: 1, x: 2, z: 4 }] };
      await put(q); return J({ id, token: q.token });
    }
    const q = await S.get('p:' + b.id);
    if (!q || q.token != b.token) return J({ e: 'ورود نامعتبر' }, 401);
    if (q.banned) return J({ e: 'حساب شما مسدود شده است' }, 403);
    tick(q, c);
    let extra = {};
    if (p == 'build') {
      const d = B[b.type], x = b.x | 0, z = b.z | 0;
      if (!d || b.type == 'hq') return E('ساختمان نامعتبر');
      if (x < 0 || z < 0 || x > 9 || z > 9 || q.b.some(o => o.x == x && o.z == z)) return E('اینجا جا نیست');
      if (q.b.length >= 4 + 3 * hq(q)) return E('مقر را ارتقا دهید تا جای بیشتری باز شود');
      const cost = Math.ceil(d.c * c.cost); if (q.gold < cost) return E('طلا کافی نیست');
      q.gold -= cost; q.b.push({ id: ++q.nid, t: b.type, l: 1, x, z });
    } else if (p == 'up') {
      const o = q.b.find(y => y.id == b.bid); if (!o) return E('ساختمان پیدا نشد');
      if (o.l >= (o.t == 'hq' ? 10 : hq(q) + 2)) return E(o.t == 'hq' ? 'به حداکثر سطح رسیده' : 'اول مقر را ارتقا دهید');
      const cost = Math.ceil(B[o.t].c * (o.l + 1) * c.cost); if (q.gold < cost) return E('طلا کافی نیست');
      q.gold -= cost; o.l++;
    } else if (p == 'move') {
      const o = q.b.find(y => y.id == b.bid), x = b.x | 0, z = b.z | 0;
      if (!o) return E('ساختمان پیدا نشد');
      if (x < 0 || z < 0 || x > 9 || z > 9 || q.b.some(y => y.x == x && y.z == z)) return E('اینجا جا نیست');
      o.x = x; o.z = z;
    } else if (p == 'raid') {
      const n = Date.now(); if (n < q.raid) return E('نیروها استراحت می‌کنند: ' + Math.ceil((q.raid - n) / 1e3) + ' ثانیه');
      const a = sum(q, 'a'); if (!a) return E('اول پادگان یا موشک‌انداز بسازید');
      const o = (await all()).filter(x => x.id != q.id && !x.banned); if (!o.length) return E('هنوز حریفی در بازی نیست');
      const v = o[Math.random() * o.length | 0]; tick(v, c);
      const d = sum(v, 'd') + 10 * hq(v), win = a * (0.7 + Math.random() * 0.6) > d;
      const loot = win ? Math.floor(Math.min(v.gold * .25, 300 * hq(q))) : 0;
      const vb = v.b.map(o => ({ ...o })); let dead = [];
      if (win) { dead = v.b.filter(o => o.t != 'hq').sort(() => Math.random() - .5).slice(0, 2).map(o => o.id); v.b = v.b.filter(o => !dead.includes(o.id)); }
      q.raid = n + 30000; q.gold += loot; v.gold -= loot; q.tr = Math.max(0, q.tr + (win ? 12 : -4)); await put(v);
      extra = { raid: { win, loot, vs: v.name, clan: v.clan, a, d, vb, dead } };
    } else if (p != 'state') return E('درخواست نامعتبر');
    await put(q); return J({ ...view(q, c), ...extra });
  }
}

export default {
  fetch(req, env) {
    return env.GAME.get(env.GAME.idFromName('world')).fetch(req);
  }
};
