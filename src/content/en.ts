/**
 * All English words of the site. {name} is replaced at build time by a number the build
 * has measured, and `|` breaks a headline into lines.
 */
export const en = {
  title: '64K. Hosting that counts every byte',
  other: 'Русский',
  otherLang: 'ru',
  skip: 'Skip to the text',
  home: '64K, home',
  nav: { pricing: 'Prices', docs: 'Docs', deploy: 'Deploy' },
  menu: 'Menu',
  where: 'Address under the camera',
  touch: 'Touch the city',
  sound: 'Sound',
  release: 'Back to the text',

  top: {
    h: 'Every byte|is a house',
    p: 'Hosting for small sites. This one has {size} bytes. Write your name, and it becomes a house.',
    label: 'Your name',
    go: 'Build',
    a: 'Deploy a repo',
    flat: 'No WebGL here, so this is the city as a plan: a dot for a byte.',
  },
  street: {
    h: 'You are standing|in this text',
    p: 'The English text and its tags are {english} houses. The letter e has 101 storeys, a space only 32.',
  },
  plan: {
    h: 'Sixteen by|sixteen',
    p: 'Sixteen houses make a street, 256 make a block. This is the stylesheet, {styles} bytes.',
  },
  house: {
    h: 'Eight windows,|one letter',
    p: 'A window is a bit: lit is one, dark is zero. This house is the first letter of the headline. Press any other house.',
  },
  code: {
    h: 'Lights on|means running',
    p: 'A street is lit while its function runs. The brightest one draws this city.',
  },
  centre: {
    h: 'Downtown|speaks Russian',
    p: 'A Cyrillic letter takes two bytes, and the first is 208 or 209. Those are the tallest houses here.',
    a: 'Read it in Russian',
  },
  receipt: {
    h: 'The receipt',
    p: 'We print one for every deploy.',
    part: 'Quarter',
    from: 'Address',
    bytes: 'Bytes',
    names: {
      head: 'Head',
      styles: 'Styles',
      english: 'English',
      russian: 'Russian',
      shader: 'Shader',
      font: 'Typeface',
      script: 'Script',
    },
    house: 'House of',
    total: 'Total',
    left: 'Left of 65,536',
  },
  many: {
    h: 'The usual page|is 37 of these',
    p: 'The median page of 2025 weighed 2,412\u00a0kB.',
    src: 'Web Almanac 2025',
    a: 'What that costs',
  },
  lot: {
    h: 'The whole file',
    p: '{size} houses. {script} of them are the script, {styles} the styles, {english} the English, and this picture is drawn by {shader}.',
  },

  pricing: {
    h: 'You pay for|what leaves',
    p: 'The first 10 GB a month are free. After that a gigabyte is €0.08. These are sample prices: 64K is an invented company.',
    weight: 'Page weight',
    visits: 'Visits a month',
    sizes: 'Try a size',
    one: 'This page',
    trip: 'One round trip, 14 kB',
    median: 'Median page, 2,412 kB',
    sent: 'Sent',
    cities: 'Cities of 64 KiB',
    month: 'A month',
    a: 'Deploy a repo',
  },
  docs: {
    h: 'Three lines|of settings',
    p: 'Put them in 64k.toml at the root of the repo and push.',
    build: 'The command that builds the site.',
    serve: 'The folder it leaves behind.',
    limit:
      'The most one page may weigh, in bytes. One more and the build stops and names its address.',
    h2: 'Go to a byte',
    p2: 'Every byte here has an address you can send to someone.',
    label: 'Address',
    go: 'Go',
    h3: 'Read the city',
    legend: [
      ['Height', 'The value of the byte, from 0 to 255.'],
      ['White or black quarter', 'Neighbouring parts of the file are printed in reverse.'],
      ['Pink', 'Your own bytes.'],
      ['Cars', 'Set bits. They drive in the order they stand in the file.'],
      ['Sound', 'The same bytes, played. Empty land is silent.'],
    ],
    a: 'Deploy a repo',
  },
  deploy: {
    h: 'Deploy|a repo',
    p: 'This is a demo. It contacts no one and creates nothing.',
    repo: 'Repository',
    regions: 'Regions',
    r: ['Frankfurt', 'Singapore', 'São Paulo'],
    limit: 'Stop the build over 65,536 bytes',
    go: 'Deploy',
    log: 'Build log',
  },
  lost: {
    h: 'Nothing built|at 0x194',
    p: '404 in hexadecimal is 0x194. That plot is kept empty, and so is the address you asked for.',
    a: 'To the first byte',
    b: 'Prices',
  },
};

export type Copy = typeof en;
