import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { TextStyle } from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import Link from '@tiptap/extension-link'
import { supabase } from '../supabase'
import { useNotifications } from '../context/NotificationContext'


const COULEURS = [
  { nom: 'Brun', valeur: '#5a2e0e' },
  { nom: 'Orange', valeur: '#c07020' },
  { nom: 'Rouge', valeur: '#c0392b' },
  { nom: 'Vert', valeur: '#3B6D11' },
  { nom: 'Noir', valeur: '#1a1a1a' },
]

function EditeurTexte({ contenu, onChange }) {
  const { demanderTexte, notifier } = useNotifications()
  const editor = useEditor({
    extensions: [StarterKit, Image, TextStyle, Color, Link.configure({ openOnClick: false })],
    content: contenu || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  async function insererImage(e) {
    const fichier = e.target.files[0]
    if (!fichier || !editor) return

    const nomFichier = `${Date.now()}_${fichier.name}`
    const { error } = await supabase.storage.from('photos-produits').upload(nomFichier, fichier)

    if (!error) {
      const { data } = supabase.storage.from('photos-produits').getPublicUrl(nomFichier)
      editor.chain().focus().setImage({ src: data.publicUrl }).run()
    } else {
      notifier('Erreur upload : ' + error.message, 'erreur')
    }
    e.target.value = ''
  }

  if (!editor) return null

  const btnStyle = (actif) => ({
    background: actif ? 'var(--f-heading)' : 'var(--f-bg-subtle)',
    color: actif ? '#FFFFFF' : 'var(--f-heading)',
  })

  return (
    <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--f-border)' }}>
      <div className="flex gap-1 p-2 flex-wrap items-center" style={{ background: 'var(--f-card)', borderBottom: '1px solid var(--f-border)' }}>
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()}
          className="text-xs px-2 py-1 rounded-md font-bold" style={btnStyle(editor.isActive('bold'))}>
          Gras
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()}
          className="text-xs px-2 py-1 rounded-md italic" style={btnStyle(editor.isActive('italic'))}>
          Italique
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className="text-xs px-2 py-1 rounded-md" style={btnStyle(editor.isActive('heading', { level: 2 }))}>
          Titre
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()}
          className="text-xs px-2 py-1 rounded-md" style={btnStyle(editor.isActive('bulletList'))}>
          Liste
        </button>
        <button type="button"
          onClick={async () => {
            if (editor.isActive('link')) {
              editor.chain().focus().unsetLink().run()
            } else {
              const url = await demanderTexte('Adresse du lien :', { titre: 'Insérer un lien', valeur: 'https://' })
              if (url) editor.chain().focus().setLink({ href: url, target: '_blank' }).run()
            }
          }}
          className="text-xs px-2 py-1 rounded-md" style={btnStyle(editor.isActive('link'))}>
          {editor.isActive('link') ? 'Suppr. lien' : 'Lien'}
        </button>

        <div className="flex items-center gap-1 ml-1 pl-2" style={{ borderLeft: '1px solid var(--f-border)' }}>
          <span className="text-xs mr-1" style={{ color: 'var(--f-muted)' }}>Couleur :</span>
          {COULEURS.map(c => (
            <button
              key={c.valeur}
              type="button"
              onClick={() => editor.chain().focus().setColor(c.valeur).run()}
              title={c.nom}
              className="w-5 h-5 rounded-full border"
              style={{ background: c.valeur, borderColor: 'var(--f-border)' }}
            />
          ))}
          <button type="button" onClick={() => editor.chain().focus().unsetColor().run()}
            className="text-xs px-2 py-1 rounded-md ml-1" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-heading)' }}>
            Réinitialiser
          </button>
        </div>

        <label className="text-xs px-2 py-1 rounded-md cursor-pointer ml-1" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-heading)' }}>
          📷 Insérer une image
          <input type="file" accept="image/*" onChange={insererImage} className="hidden" />
        </label>
      </div>

      <div className="p-3 min-h-[500px]" style={{ color: 'var(--f-heading)', background: 'var(--f-card)' }}>
        <EditorContent editor={editor} />
      </div>
      <style>{`
        .ProseMirror { color: var(--f-heading); outline: none; min-height: 460px; }
        .ProseMirror p { margin: 0 0 10px; }
        .ProseMirror h2 { font-size: 1.1rem; font-weight: 700; margin: 16px 0 8px; }
        .ProseMirror ul { padding-left: 20px; margin: 0 0 10px; list-style: disc; }
        .ProseMirror li { margin: 3px 0; }
        .ProseMirror a { color: var(--f-accent); text-decoration: underline; }
        .ProseMirror strong { color: var(--f-heading); }
      `}</style>
    </div>
  )
}

export default EditeurTexte
