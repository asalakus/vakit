const E=require('../www/engine.js');const a=require('assert');
let r=E.hesapla({imsak:'03:15',gunes:'05:20',ogle:'12:53',aksam:'20:24'});
a.strictEqual(r.istiva,'11:49');a.strictEqual(r.kerahatSure,64);a.strictEqual(r.kerahatBitis,'12:53');
a.strictEqual(E.hesapla({imsak:'03:15',gunes:'05:20',ogle:'12:53',aksam:'20:25'}).istiva,'11:50');
a.strictEqual(E.hesapla({imsak:'22:00',gunes:'23:00',ogle:'00:30',aksam:'02:00'}).istiva,'00:00');
a.strictEqual(E.hesapla({imsak:'04:10',gunes:'06:00',ogle:'13:00',aksam:'19:30'}).istiva,'11:50');
console.log('Tüm istiva/kerahat testleri geçti');
