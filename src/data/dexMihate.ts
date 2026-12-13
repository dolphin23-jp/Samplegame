/**
 * ミハテ図鑑の ならび（docs/v2/MONSTERS.md §3。160 項目。冒険の 順で、系統は まとめて ならべる）。
 * まだ データの ない 種族の id も ふくむ（作った 種族から 図鑑に 出る。world/index.ts の CAMPAIGNS.mihate.dexOrder）。
 * 地方の姿は <元の id>_mihate。ソラツギの 種族は 体験版と おなじ id。
 */
export const MIHATE_DEX: readonly string[] = [
  'mebaku', 'shidabaku', 'kokeyama', 'hikoro', 'susurou', 'noroshigami', 'hariko', 'namibari',
  'kitaboshi', 'piichiku', 'agehibari', 'sorautai', 'yadomochi', 'tobiko', 'namitobi', 'umimou',
  'sangohime', 'birikura', 'dengasa', 'horafuki', 'kayane', 'hozumi', 'hashiriko', 'sakigake',
  'mizugomori', 'yuukage', 'horewan', 'hanasakainu', 'kagiwake', 'karasuke', 'hauchiwa', 'kosodoro',
  'kaitou', 'oriko', 'senbazuru', 'orifune', 'shiomachi', 'komai', 'bugakuhime', 'zazenbo',
  'gokousou', 'sansho_mihate', 'hanzaki_mihate', 'yagori_mihate', 'tonboryu_mihate', 'numapyon', 'sumougaeru', 'samidare',
  'mizusashi', 'dokumi', 'dokumidori', 'hanekoma', 'ashinami', 'hitsujigumo', 'kazaguru', 'fuusha',
  'itomaki_mihate', 'ayatori_mihate', 'yakkodako', 'kenkadako', 'watabo', 'watagumo', 'watahime', 'pettan',
  'kineusa', 'urinbo', 'moushishi', 'mokumoku', 'raiun', 'sunagumo', 'gakeko', 'zeppeki',
  'chibihebi', 'uwabami', 'moguta', 'kuwamogu', 'jariko', 'kiraseki', 'raiseki', 'meiseki',
  'tsuruhashigi', 'taniwatari', 'kazebukuro_mihate', 'akatsuchi', 'sougan', 'chisouryuu', 'kujiko', 'daikichi',
  'daikyou', 'sunaoyogi', 'kanatokage', 'kobuko', 'shinkirou', 'mihariko', 'kagehakari', 'yoimachi',
  'kamakuran_mihate', 'sumikoro', 'okibi', 'yukimame', 'yukienaga', 'soriko', 'yukiwatari', 'kororin_mihate',
  'nebukuro_mihate', 'bonbori_mihate', 'yomiakari_mihate', 'mizoreko', 'furappe', 'kyokkou', 'matsuryu_mihate', 'shimozaru',
  'fubukimashira', 'fukumochi', 'ginyoku', 'tsuraragi', 'itoboshi', 'chikaboshi', 'pirihige', 'higeakari',
  'mowatake_mihate', 'dokugasa_mihate', 'kawahori', 'koumorigasa', 'torokkon', 'hanegai', 'minawa', 'moyamushi',
  'kiriga', 'kokeshin', 'ichimatsu', 'tekage', 'kageegitsune', 'fuuriri', 'takaneko', 'mineoroshi',
  'fuwaishi', 'hakuunseki', 'onikko_mihate', 'kanabou_mihate', 'momoppa', 'hagoromo', 'konpei', 'kiraboshi',
  'hakeko', 'nuritsubushi', 'tsurugiuo', 'shiokaze', 'kokiba', 'nagakiba', 'hiratsuno', 'hyougajika',
  'utsushimi', 'yoroiko', 'karamusha', 'oboromusha', 'hoshiyomi', 'hitoyojima', 'ishibumi', 'amanoseki',
];
