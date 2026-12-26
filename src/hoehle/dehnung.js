// Erzeugt von pruef/hoehle_dehnung.js, nicht von Hand ändern. Je Stück (32 m) ein Buchstabe: a = 0.95, dann in Schritten von 0.05.
const T = 'hdgfifjkdgklhmchkipmkligkjimifbeccbeflefcdbceffhghhaffbfheccaefkgfimecdahfgdbfedadbbcecgjfgfggegdfffdjmoihiejfeefegkhfiidkdgfegceiccefffcgcbaaacdccbcabdcbbbaadcaaddbcbgabcaaaabbbaccabgbcaaaccdccdcccacaababbdcaaabdcdbcdacccabbdcacbcabbbbacafaibbecbcdgcaceadbcbceabbhcbebadbcchdcaddaabaaacaaffabaadaaabbaabaaabcadaaaabbbcbaabccb';
/** So viel schneller als ein echter Abstand wächst form() im Stück um s höchstens */
export const dehnungBei = (s) => 0.95 + 0.05 * Math.max(0, (T.charCodeAt(s / 32) || 109) - 97);
