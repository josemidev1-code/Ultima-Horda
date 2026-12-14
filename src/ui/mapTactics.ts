/** Consejos de apertura contrastados con las rutas del simulador. */
export const mapTactics: Readonly<Record<string, string>> = {
  emisora: 'Si se llena el centro, rodea la radio por mantenimiento al norte o gana distancia en la zona de maniobra al sur.',
  gasolinera: 'Reparte la defensa entre la carretera del norte y los dos accesos laterales.',
  muelle: 'Pon trampas entre los contenedores y cubre los dos giros junto a la radio.',
  hospital: 'Pon trampas entre las alas de urgencias al oeste. Deja un puesto libre para vigilar las otras tres puertas.',
};

/** Enmarca la miniatura real sin tapar las celdas transitables. */
export function missionPlan(id: string, src: string): string {
  if (id !== 'emisora')
    return `<figure><img src="${src}" alt="Plano del terreno: las puertas aparecen en rojo y la radio en turquesa."/><figcaption>Plano del terreno</figcaption></figure>`;

  return `<figure class="patio-plan">
    <span>Norte</span> Mantenimiento
    <img src="${src}" alt="Plano del Patio: puertas al oeste y al este en rojo, radio central en turquesa."/>
    <span>Sur</span> Maniobra
    <figcaption><span>Entradas O y E</span><span>Radio</span></figcaption>
  </figure>`;
}
