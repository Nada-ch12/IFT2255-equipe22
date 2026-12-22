// B1 : le service catalogue lit les copies produites par ClientPlanifium.
// Pour le cas imposé, la recherche est faite par sigle exact.
export class ServiceCatalogue {
  constructor({ clientPlanifium }) {
    this.clientPlanifium = clientPlanifium;
  }

  async chercherCours(sigle) {
    const copie = await this.clientPlanifium.lireCours(sigle);
    const resultat = copie.versJSON();
    // Une copie de secours est à vérifier même si ses préalables étaient exacts.
    return {
      ...resultat,
      type: 'COURS',
      aVerifier: resultat.aVerifier || copie.estCopieLocale(),
    };
  }
}
