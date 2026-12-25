let liste = [];

export async function konulariYukle(adres = 'veri/konular.json') {
  liste = await (await fetch(adres)).json();
  return liste;
}

export const dersler = sinav => liste.filter(d => d.sinav === sinav).map(d => d.ders);
export const konular = (sinav, ders) => liste.find(d => d.sinav === sinav && d.ders === ders)?.konular ?? [];
export const dersVar = (sinav, ders) => liste.some(d => d.sinav === sinav && d.ders === ders);
