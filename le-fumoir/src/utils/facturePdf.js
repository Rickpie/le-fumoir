// Facture → PDF A4, fabriqué dans le navigateur (rien n'est envoyé à un serveur),
// puis partagé (téléphone : Gmail, Mail, WhatsApp…) ou téléchargé (ordinateur).
// Les bibliothèques ne sont chargées qu'au premier clic.

const LARGEUR_PX = 794 // largeur d'une page A4 à l'écran : même rendu sur téléphone et ordinateur

export async function fabriquerPdf(element, nomFichier) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')])
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#ffffff',
    windowWidth: LARGEUR_PX,
    onclone: (_doc, copie) => {
      Object.assign(copie.style, { width: `${LARGEUR_PX}px`, maxWidth: 'none', border: 'none', borderRadius: '0' })
    },
  })

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const largeur = 210
  const hauteurPage = 297
  const hauteur = (canvas.height * largeur) / canvas.width
  const image = canvas.toDataURL('image/jpeg', 0.92)
  // Facture plus longue qu'une page : on la répartit sur plusieurs pages
  for (let y = 0; y < hauteur; y += hauteurPage) {
    if (y > 0) pdf.addPage()
    pdf.addImage(image, 'JPEG', 0, -y, largeur, hauteur)
  }
  return new File([pdf.output('blob')], nomFichier, { type: 'application/pdf' })
}

// Renvoie 'partage', 'telecharge', 'annule' ou 'geste' (le navigateur veut un nouvel appui sur le bouton)
export async function partagerPdf(fichier, titre) {
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: titre, text: titre })
      return 'partage'
    } catch (err) {
      if (err.name === 'AbortError') return 'annule'
      if (err.name === 'NotAllowedError') return 'geste'
      throw err
    }
  }
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(fichier)
  lien.download = fichier.name
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
  return 'telecharge'
}
