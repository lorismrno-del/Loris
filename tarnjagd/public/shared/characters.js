// Die 10 Charaktere. Aussehen wird in public/js/models.js daraus gebaut.
// hair: short | long | bun | afro | bob | bald | beanie | cap | spiky
// top: hoodie | jacket | tshirt | cardigan | robot     bottom: jeans | shorts | robot
// extra: glasses | sunglasses | beard | mustache
export const CHARACTERS = [
  { name: 'Max',  skin: 0xe8b894, hair: 'short',  hairColor: 0x5a3a22, top: 'hoodie',   topColor: 0x3a6fd8, bottom: 'jeans',  bottomColor: 0x2e3d5c, shoes: 0xf2f2f2, extra: [] },
  { name: 'Lena', skin: 0xf1c6a5, hair: 'long',   hairColor: 0xe0c070, top: 'jacket',   topColor: 0xd23c3c, bottom: 'jeans',  bottomColor: 0x3b4a6b, shoes: 0x2b2b2b, extra: [] },
  { name: 'Ali',  skin: 0xc68e5e, hair: 'short',  hairColor: 0x1d1612, top: 'tshirt',   topColor: 0x2e9a5a, bottom: 'jeans',  bottomColor: 0x3d3d45, shoes: 0x202020, extra: ['beard'] },
  { name: 'Mia',  skin: 0x8d5a3a, hair: 'bun',    hairColor: 0x1e1410, top: 'hoodie',   topColor: 0xf2b928, bottom: 'jeans',  bottomColor: 0x22304d, shoes: 0xf2f2f2, extra: [] },
  { name: 'Ben',  skin: 0xf0c29e, hair: 'beanie', hairColor: 0xe8742a, top: 'hoodie',   topColor: 0x7d8590, bottom: 'jeans',  bottomColor: 0x2b2f38, shoes: 0x3a2a1e, extra: [] },
  { name: 'Sara', skin: 0xe3b08a, hair: 'long',   hairColor: 0x15110f, top: 'jacket',   topColor: 0x7b4bc4, bottom: 'jeans',  bottomColor: 0x1f2433, shoes: 0xf2f2f2, extra: ['glasses'] },
  { name: 'Tom',  skin: 0xd8a47f, hair: 'bald',   hairColor: 0x000000, top: 'jacket',   topColor: 0x1c1c1f, bottom: 'jeans',  bottomColor: 0x34363c, shoes: 0x111111, extra: ['sunglasses', 'beard'] },
  { name: 'Noah', skin: 0x6e4429, hair: 'afro',   hairColor: 0x171110, top: 'tshirt',   topColor: 0xf4f4f4, bottom: 'shorts', bottomColor: 0x3b6e9e, shoes: 0xd84a3a, extra: [] },
  { name: 'Opa Karl', skin: 0xeec3a4, hair: 'short', hairColor: 0xd5d5d5, top: 'cardigan', topColor: 0x8a5a36, bottom: 'jeans', bottomColor: 0x4d4a44, shoes: 0x3a2a1e, extra: ['glasses', 'mustache'] },
  { name: 'Robo', skin: 0xb8c0c8, hair: 'robot',  hairColor: 0x30e0ff, top: 'robot',    topColor: 0x8c96a0, bottom: 'robot',  bottomColor: 0x5c646c, shoes: 0x30363c, extra: [] },
];

export const validChar = c => Number.isInteger(c) && c >= 0 && c < CHARACTERS.length;
