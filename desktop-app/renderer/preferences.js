// Settings is scoped to the current workspace. Only category identifiers are remembered.
function settingsCenter(card, bar) {
  const categories = [
    ['Business', 'contact', business],
    ['Desktop', 'monitor', desktopSettings],
    ['Online account', 'users', accountSettings],
    ['Backup & recovery', 'history', backups],
    ['Help & updates', 'circle-help', support],
  ]
  const key = 'settings-section-' + sessionInfo.id
  card.classList.add('settings-center')
  const choices = add(card, 'div', '')
  choices.className = 'settings-choices'
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', 'Settings category')
  const content = add(card, 'div', '')
  content.className = 'settings-content'
  content.setAttribute('role', 'region')
  content.setAttribute('aria-labelledby', 'preferences-title')
  const buttons = categories.map(([label, icon], index) => {
    const button = action(choices, label, () => select(index))
    const img = document.createElement('img')
    img.alt = ''
    img.src = icon + '.svg'
    button.prepend(img)
    return button
  })
  function select(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    const [title, , draw] = categories[index]
    localStorage.setItem(key, title)
    content.replaceChildren()
    add(content, 'h2', title).id = 'preferences-title'
    draw()
  }
  function item(title, detail, ...controls) {
    const row = add(content, 'div', '')
    row.className = 'settings-item'
    const label = add(row, 'div', '')
    add(label, 'h3', title)
    add(label, 'p', detail)
    const commands = add(row, 'div', '')
    commands.className = 'settings-buttons'
    for (const [name, handler, primary] of controls) {
      action(commands, name, typeof handler === 'string' ? () => dispatch(handler) : handler, primary)
    }
  }
  function business() {
    if (!db.business || !db.clients.length || !db.invoices.length) {
      const welcome = add(content, 'div', '')
      welcome.className = 'settings-setup'
      const next = !db.business
        ? ['Name your business', 'Start with the name you want customers to see on new invoices.', 'business']
        : !db.clients.length
          ? ['Add your first client', 'Save a customer to use in quotes and invoices.', 'client']
          : ['Create your first invoice', 'Choose a client and add products or services.', 'newInvoice']
      add(welcome, 'p', next[1])
      action(welcome, next[0], () => $('#' + next[2]).click(), true)
    }
    item(db.business || 'Untitled business',
      db.clients.length + ' clients · ' + db.invoices.length + ' invoices · Local revision ' + sessionInfo.rev,
      ['Edit business', () => $('#business').click()])
    item('Invoice footer', db.note || 'Add payment instructions or a short note to printed invoices.',
      ['Edit footer', () => edit('Invoice footer', [['note', 'Message (optional)', 'textarea', db.note]],
        values => save({...db, note: values.note}))])
    item('Local workspaces', 'Each business keeps separate records and revision history on this computer.',
      ['Switch business', 'Switch business'], ['New business', 'New business'])
  }
  function desktopSettings() {
    item('Appearance and desktop integration', 'Choose a theme, layout and text size. Configure notifications, tray and startup options. GPU changes apply after restart.',
      ['Switch theme', 'Theme'])
    item('Connected devices', 'Review installed printers, displays and scanner input.',
      ['Hardware', 'Hardware'])
    item('Reset workspace layout', 'Restore the standard layout and close open tabs for this business. Your records stay intact.',
      ['Reset layout', () => {
        if (confirm('Close all workspace tabs and restore the standard layout?')) dispatch('Reset layout')
      }])
  }
  function accountSettings() {
    item('BlizFlow online', 'Open the hosted account window to use your existing account or register. Signing in alone does not upload your local business.',
      ['Sign in', () => request('online'), true], ['Create account', () => request('online', 'register')])
    item('Manual sync', 'Requires the hosted connector and account verification. Only supported contacts and eligible single-item invoices can transfer. Review your business and save a backup first.',
      ['Review sync', 'Sync'])
  }
  function backups() {
    item('Encrypted backup', 'Save a copy for this operating system user. Keep a separate copy outside your working folder.',
      ['Save backup', 'Backup', true], ['Open folder', () => $('#folder').click()])
    item('Restore a copy', 'Review an encrypted .blizflow file or an earlier JSON backup and import it as a separate business.',
      ['Choose backup', 'Restore'])
    item('Revision history', 'Review previous local revisions before recovering an earlier version.',
      ['View history', 'History'])
  }
  function support() {
    item('Getting started', 'Learn the desktop shortcuts, workspaces and backup workflow.',
      ['Open guide', 'Guide'])
    item('Diagnostics', 'Inspect the local application environment.',
      ['Open diagnostics', 'Diagnostics'])
    item('BlizFlow Desktop ' + sessionInfo.version, 'Supported installations download verified updates automatically and install them on exit. Check here to restart sooner.',
      ['Check for updates', 'Check for updates'], ['About', 'About'])
    item('BlizFlow Support', 'Open the support website in your browser.',
      ['Open support website', () => request('support'), true])
  }
  action(bar, 'Preferences', () => dispatch('Preferences'))
  const last = categories.findIndex(([name]) => name === localStorage.getItem(key))
  select(db.business && last >= 0 ? last : 0)
}
