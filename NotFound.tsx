import { Link } from 'react-router'
import { useSiteLanguage } from '@/App'
import { Button } from '@/components/ui/button'
import { Brand } from '@/components/Brand'

export default function NotFound() {
  const { language, setLanguage } = useSiteLanguage()
  const hi = language === 'hi'
  return (
    <>
      
      <main className="grid min-h-dvh place-items-center bg-secondary px-gutter py-12 text-center">
      <div className="max-w-lg">
        <div className="flex items-center justify-between gap-4"><Link to="/" aria-label={hi ? 'मेसन एंड हेल्पर होम' : 'Mason & Helper home'}><Brand /></Link><label className="flex min-h-11 items-center gap-2 text-sm font-medium"><span className="sr-only">{hi ? 'भाषा चुनें' : 'Choose language'}</span><select aria-label={hi ? 'भाषा चुनें' : 'Choose language'} defaultValue={language} onChange={e => setLanguage(e.target.value as 'hi' | 'en')} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="hi">हिंदी</option><option value="en">English</option></select></label></div>
        <p className="mt-12 font-label text-sm font-semibold uppercase tracking-[0.14em] text-primary">{hi ? '४०४ · पेज नहीं मिला' : '404 · Page not found'}</p>
        <h1 className="mt-3 text-4xl md:text-5xl">{hi ? 'यह रास्ता काम तक नहीं पहुँचता।' : 'This path doesn’t lead to the work.'}</h1>
        <p className="mx-auto mt-4 max-w-prose text-muted-foreground">{hi ? 'पता गलत हो सकता है या पेज हटाया गया हो सकता है। किसी कामगार को खोजने के लिए निर्देशिका पर लौटें।' : 'The address may be mistyped or the page may have moved. Head back to the directory to find a trade.'}</p>
        <Button asChild className="mt-8 min-h-11"><Link to="/">{hi ? 'Mason & Helper पर लौटें' : 'Return to Mason & Helper'}</Link></Button>
      </div>
      </main>
    </>
  )
}
