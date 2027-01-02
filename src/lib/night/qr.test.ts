import { expect, it } from 'vitest';
import { qrCode } from './qr.ts';

const text = 'https://mixed-chess-arts.example/night/AbC_-123'.repeat(6);

/** Made by qrencode 4, with `qrencode -8 -l M -m 0`. Each row is a number: a 1, then its squares. */
const theirs = [
	{
		length: 80,
		mask: 7,
		rows: '3hu6a0e7 2nacmwqp 312zina5 314klie5 311pl659 2nekv2o1 3hy50u4f 1r7y6mf4 2scsqye8 2b0lu1qh 2xaqs1q3 29ceirp4 1zt3ey8b 2xzl8z51 2bnmlcl3 203txt8w 2metaszy 1yeouz8b 36apz6dv 2b5zsm5q 2pcs0ggq 34kqr9t7 2ghnrdhd 29aqjgar 3c5ypx0q 1xao3v8v 2o9265qh 29zx82v6 34zi49o5 1rc4oqai 3hsusd3v 2negvuot 312vr94r 3167gv24 314l6p83 2n7obmqo 3i0ejq8b'
	},
	{
		length: 123,
		mask: 6,
		rows: 'b202vskgov 8dhhnvucsh 9l11cvtqot 9kt5uzq2jh 9l2bk1g3tp 8cyfszt0sh b224bj3mv3 5jmkd0vw8w 905cxxa4rb 7qpzx5khkl 6hsa16ch15 86aoy2sn8c 83xv7m3yc8 b0zmg7u0de afxej18oij 8s14pk8ya5 8avqjechue 5xegjavf24 64ex87ek25 82cnjlnh8r 8pqc5ujppd 5kstfgbvfq 6xcgtr806p axlxjwjk7x a9wxn3df88 9jju3qgie4 6knzj3dhbx ahy2pak55p ajf7t56yz1 915dpur94e 7sl4il9jl9 7aw1qcvoqy a72bbet034 6j4xdvkkvw a40bp1cwrt 7khw5fu5rx 7p2rtjisi8 au79qefa34 73gweacg9n 7zf8ukdj8f ags7ed0pvf 5jzfsd5vdo b1zr1oq0k5 8dmgkhpd01 9l3mlp3yew 9ky7c1x5uu 9ks2oyjl85 8d13u3dqo7 b25xlcjvsp'
	},
	{
		length: 213,
		mask: 2,
		rows: '26ljhas4eum7 1nfp6pwlf681 1w56wjsias0t 1w5etd2lanh9 1w6ww3unlu1p 1nk0ay2un4g1 26mn2pztucu7 13injba79fk0 1wpdim5uiovw 1bgirslml76h 1n35pkhq8ffc 1bgatt6sp8cf 1ot0huddwofb 1xp1lujtrr81 1g83im4hzrdq 1ybbe1n0ij3y 1562k2ub0e6a 1n83kgpcfztl 1grxfivsht5y 1a7rcv5m4d3w 1ugj17yq26m8 1coblbrbukrl 1zbycd5pdb6u 1qgoeerbb9bx 1uzdsqal8sqz 1uod7gdfkpix 1asjtmuprjss 1jkl8pn731g4 17jy2toc8guy 1tfeud0gual2 1i6durp5k6pq 19li2ah9vv8f 23gr69v16hps 1dhkh2kcm4dq 1vhsbcrdx48b 1qy0l4qyot3g 1z8u66807log 1z3tf05sbirz 1ffn6hul5nry 2500xx1i3mg6 25azpm1gj1ar 1m4kt83y2ovh 1jxfb5kq6zw6 1izkrnkef69b 1wpxc8kh7yqj 1rj9460n5og7 1t216c50ui0e 25t51izmt7t0 13yz5nlocw6x 13it5b1q2tqs 26k8ylnbv0wi 1nj4gm3amal9 1w5obqu9shdg 1w5eahzk7fao 1w4vdcfhrr7o 1ngouv545b8c 26njhnb9olwa'
	}
];

it.each(theirs)('makes the same code as another program, for $length letters', ({ length, mask, rows }) => {
	const code = qrCode(text.slice(0, length), mask);
	expect(code.map((row) => BigInt(`0b1${row.map(Number).join('')}`).toString(36)).join(' ')).toBe(rows);
});

it('is as large as the text needs, and refuses what does not fit', () => {
	expect([14, 15, 84, 213].map((length) => qrCode(text.slice(0, length)).length)).toEqual([21, 25, 37, 57]);
	expect(() => qrCode(text.slice(0, 214))).toThrow('Too long');
});
