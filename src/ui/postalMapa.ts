// Postales originales de campaña. Ilustran el horizonte, no sustituyen al plano de juego.
// Sin <defs> ni IDs globales: pueden aparecer varias veces en la misma pantalla.
const emisora = `
  <path fill="#32729a" d="M0 0h160v80H0z"/>
  <path fill="#78d8ce" d="M0 21l46 7-20 4 134-13v61H0z"/>
  <circle fill="#fff3bb" cx="105" cy="38" r="20"/>
  <path fill="#37899b" d="M0 56l28-18 17 10 14-7 32 14 29-8 20-10 20 9v34H0z"/>
  <path fill="#13344b" d="M0 39l30 8v17h14V48l26-4v18h25V45l22 4v14h13V47l30-8v41H0z"/>
  <path fill="#26647a" d="M0 43l25 6v14L0 66zm160 0-25 6v14l25 3zM31 65h98l31 15H0z"/>
  <path fill="none" stroke="#102940" stroke-width="4" d="M64 62l15-40h2l15 40m-23-6 14-14H73l14 14M80 14v16M62 59h36"/>
  <path fill="none" stroke="#ff694c" stroke-width="4" d="M71 38h18M66 51h28"/>
  <circle fill="#ff5438" cx="80" cy="19" r="6"/>
  <path fill="none" stroke="#fffbd0" stroke-width="3" stroke-linecap="round"
    d="M70 12q-5 7 0 14m20-14q5 7 0 14M64 7q-9 12 0 24M96 7q9 12 0 24M29 48h14m74 0h14"/>
  <path fill="#0c253e" d="M0 72l65-5 27 3-44 10H0zm160-5-67 13h67z"/>`;

const gasolinera = `
  <path fill="#9d4770" d="M0 0h160v80H0z"/>
  <path fill="#f58968" d="M0 25l96-13-36 11 100-6v63H0z"/>
  <circle fill="#ffe89e" cx="46" cy="37" r="21"/>
  <path fill="#a24a59" d="M0 32l18 1 5 10 42 5 57-3 5-10 20-1 5-7h8v53H0z"/>
  <path fill="#352443" d="M0 57l160-6v29H0zM30 33l54-12 49 6-14 14-70 3z"/>
  <path fill="#80334b" d="M49 40l65-2-29-6zM55 39h6v21h-6zM103 38h7v21h-7z"/>
  <path fill="#ffeaae" d="M30 25l56-10 47 7v9l-47-5-56 10zM53 38h15v3H53zM96 36h17v3H96z"/>
  <path fill="#f34033" d="M30 25l56-10v7L30 32zM65 47h13v17H65zM94 46h11v15H94z"/>
  <path fill="#ac2c3c" d="M86 15l47 7v5l-47-5z"/>
  <path fill="none" stroke="#ffe8ad" stroke-width="3" d="M67 51h9m20-1h7m-24 0q5 0 5 6t-5 2"/>
  <path fill="#e79472" d="M0 62l48-4-17 4 129 1v3H55L21 80H0l37-15H0z"/>
  <path fill="#ffd47f" d="M73 74l31-1 14 4H67zM53 69h21v2H49z"/>
  <path fill="#331c3b" d="M9 59V21h4v37zm-5-34v-4h14v4zM139 60V32h5v28z"/>
  <path fill="#fff3bd" d="M131 28h20l-3 12-7 3-8-3z"/>`;

const muelle = `
  <path fill="#1d3965" d="M0 0h160v80H0z"/>
  <circle fill="#dcfeff" cx="114" cy="27" r="16"/>
  <path fill="#6899c1" d="M0 47l25-20 24 16 21-7 24 14 46-19 20 10v39H0z"/>
  <path fill="#dbffff" d="M7 39l18-12 13 9-13-4-5 5-3-2zM16 12h3v3h-3zm29 6h3v3h-3zm83-9h3v3h-3zm15 12h3v3h-3zM32 6h3v3h-3z"/>
  <path fill="#102c4a" d="M0 54l160-7v33H0z"/>
  <path fill="none" stroke="#102642" stroke-width="3" d="M35 32L67 9l51 11v17m-4-2q3 7 7 0"/>
  <path fill="#ffad39" d="M53 64l10-53 7-2 12 55h-8l-8-35-6 35zM34 28l89-12v7L34 36z"/>
  <path fill="#fff6c1" d="M34 27l89-12v3L34 30z"/>
  <path fill="#ed6638" d="M31 34h17v9H31zm38-5h18v13H69zM93 44h34v15H93z"/>
  <path fill="#102642" d="M74 31h10v6H74zM99 48h3v9h-3zm8 0h3v9h-3zm8 0h3v9h-3z"/>
  <path fill="#30739c" d="M0 44h40v19H0zm109 14h51v22h-51zM10 73l58-4-15 5z"/>
  <path fill="#d3ffff" d="M0 43h40v4H0zm93-1h34v4H93zm16 15h51v5h-51zM30 65l64-3-6 4z"/>`;

const hospital = `
  <path fill="#26726e" d="M0 0h160v80H0z"/>
  <path fill="#70c6a9" d="M0 33L160 6v74H0z"/>
  <circle fill="#ffe9ad" cx="40" cy="25" r="16"/>
  <path fill="#15354b" d="M0 26l53 11V16h54v21l53-11v54H0z"/>
  <path fill="#45727b" d="M0 37l52 8v16L0 70zm160 0-52 8v16l52 9z"/>
  <path fill="#ffdd99" d="M12 43l13 2v7l-13-1zm23 4 10 1v6l-10-1zm113-4-13 2v7l13-1zm-23 4-10 1v6l10-1z"/>
  <path fill="#94cabd" d="M58 19h44v26H58zM0 76l56-13h48l56 13v4H0z"/>
  <path fill="#f96c4b" d="M41 47l14-9h50l14 9zM50 49h6v15h-6zm54 0h6v15h-6z"/>
  <path fill="#fff3c0" d="M41 46h78v4H41zm26 7h11v10H67zm15 0h11v10H82zM60 66h40l5 3H55z"/>
  <circle fill="#0d4350" cx="80" cy="24" r="16"/>
  <path fill="#c1fff4" d="M71 14h6v7h6v-7h6v20h-6v-8h-6v8h-6z"/>
  <path fill="#15354b" d="M0 80l51-9h58l51 9z"/>`;

export function postalMapa(id: string): string {
  const paisaje = id === 'emisora' ? emisora : id === 'gasolinera' ? gasolinera :
    id === 'muelle' ? muelle : id === 'hospital' ? hospital : '';
  return paisaje ? `<svg class="postal-mapa" viewBox="0 0 160 80" aria-hidden="true"
    focusable="false" preserveAspectRatio="xMidYMid slice">${paisaje}</svg>` : '';
}
