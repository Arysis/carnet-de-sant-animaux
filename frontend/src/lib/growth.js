// Zones de poids habituelles, en kg par mois d'âge. Le corgi reprend les valeurs de la première version de l'app ;
// leur source reste à vérifier avant d'ouvrir l'app au public.
const corgi = {
  low: [[2, 2], [3, 3.63], [4, 4], [5, 5.2], [6, 6.5], [7, 7.8], [8, 8.2], [9, 8.9], [10, 9.8], [11, 10.4], [12, 11], [24, 11.6]],
  high: [[2, 4.5], [3, 6.72], [4, 9.6], [5, 12.09], [6, 13.1], [7, 14.8], [8, 15.56], [9, 16.16], [10, 16.3], [11, 16.5], [12, 16.6], [24, 17]]
};
export const referenceFor = (breed) => (/corgi/i.test(breed || '') && !/cardigan/i.test(breed) ? corgi : null);
