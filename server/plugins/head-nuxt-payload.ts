export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    const movedToHead: string[] = []

    html.bodyAppend = html.bodyAppend.filter((chunk) => {
      if (
        chunk.includes('window.__NUXT__') ||
        chunk.includes('id="__NUXT_DATA__"') ||
        chunk.includes('data-nuxt-data=')
      ) {
        movedToHead.push(chunk)
        return false
      }
      return true
    })

    if (movedToHead.length > 0) {
      html.head.push(...movedToHead)
    }
  })
})
