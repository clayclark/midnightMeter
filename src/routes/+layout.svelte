<script lang="ts">
  import '@fontsource/anton/latin-400.css'
  import '@fontsource/barlow-condensed/latin-600.css'
  import '@fontsource/barlow-condensed/latin-700.css'
  import '@fontsource/barlow-condensed/latin-700-italic.css'
  import '@fontsource/barlow-condensed/latin-800.css'
  import '@fontsource/barlow-condensed/latin-800-italic.css'
  import '@fontsource/barlow-condensed/latin-900.css'
  import '@fontsource/inter/latin-400.css'
  import '@fontsource/inter/latin-600.css'
  import '@fontsource/inter/latin-700.css'
  import '@fontsource/inter/latin-800.css'
  import '../app.css'
  import { afterNavigate, onNavigate } from '$app/navigation'

  /* Smooth scrolling is for links within a page. Between pages it would glide
     the new page into place from wherever the last one was scrolled to. */
  onNavigate(({ from, to }) => {
    if (from?.url.pathname !== to?.url.pathname) document.documentElement.style.scrollBehavior = 'auto'
  })
  afterNavigate(() => { document.documentElement.style.scrollBehavior = '' })
</script>

<slot />
