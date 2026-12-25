// Bornes supérieures (BS, FCFA ; TTC si taxable, HT si exonéré) par code de prix, tirées du RPR 27.0.
// Convertie dans l'unité de l'application : ciment en sac (tonne ÷ 20), fenêtre de 1,44 m².
// Un poste absent de cette liste n'est PAS contrôlé (aucun article RPR retenu dans la base de prix).
export const BORNES_RPR = {
  '6019…1875': { bs: 2875, version: '27.0' }, // 6019 3326 244 1875, p. PDF 651
  '6019…1198': { bs: 75000, version: '27.0' }, // 6019 3326 244 1198, p. PDF 628
  '6019…1195': { bs: 185000, version: '27.0' }, // 6019 3326 244 1195, p. PDF 628
  '6019…2376': { bs: 253688, version: '27.0' }, // 6019 3326 244 2376, p. PDF 667
  'sable': { bs: 10250, version: '27.0' }, // 2222 1111 125 1111, p. PDF 42
  'gravier': { bs: 36000, version: '27.0' }, // 6019 3326 244 1924, p. PDF 653
  '6019…2241': { bs: 10212, version: '27.0' }, // 6019 3326 244 2241, p. PDF 662
  '6019…2812': { bs: 4000, version: '27.0' }, // 6019 3326 244 2812, p. PDF 682
  'ciment50': { bs: 5312, version: '27.0' }, // 6019 3326 244 1423, p. PDF 635
  'porte90': { bs: 61825, version: '27.0' }, // 6229 1111 111 1225, p. PDF 764
  'fenetre': { bs: 102240, version: '27.0' }, // 6019 3326 244 1796, p. PDF 648
  'carrelage': { bs: 30000, version: '27.0' }, // 6229 1111 111 1273, p. PDF 767
  'toit_terrasse': { bs: 19312, version: '27.0' }, // 6229 1111 111 1168, p. PDF 762
  'toit_cheneau': { bs: 9700, version: '27.0' }, // 6229 1111 111 1199, p. PDF 764
  'fouille_pm': { bs: 5000, version: '27.0' }, // 6019 3326 244 1676, p. PDF 644
  'remblai_apport': { bs: 13550, version: '27.0' }, // 6229 1111 111 1128, p. PDF 761
  'ba_elevation': { bs: 185000, version: '27.0' }, // 6019 3326 244 1195, p. PDF 628
  'plancher_h15': { bs: 41300, version: '27.0' }, // 6019 3326 244 2373, p. PDF 666
  'plancher_h20': { bs: 45012, version: '27.0' }, // 6019 3326 244 2374, p. PDF 667
  'mur_agglo20': { bs: 15600, version: '27.0' }, // 6019 3326 244 2242, p. PDF 662
  'enduit_int': { bs: 5000, version: '27.0' }, // 6019 3326 244 1752, p. PDF 647
  'enduit_ext': { bs: 5500, version: '27.0' }, // 6019 3326 244 1753, p. PDF 647
  'san_wc': { bs: 109488, version: '27.0' }, // 6229 1111 111 1256, p. PDF 766
  'san_lavabo': { bs: 57612, version: '27.0' }, // 6229 1111 111 1215, p. PDF 764
}
