'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function Topbar({ date, heading, accountName, accountInitial }: { date: string; heading: string; accountName: string; accountInitial: string }) {
  const [open, setOpen] = useState(false)

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.assign('/auth/login')
  }

  return <header className="topbar"><div><p className="eyebrow">{date}</p><h1>{heading}</h1></div><div className="profile"><button className="profile-trigger" type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><span className="avatar">{accountInitial}</span><span><strong>{accountName}</strong><small>Fleet manager</small></span><span aria-hidden="true">⌄</span></button>{open && <div className="profile-menu" role="menu"><a role="menuitem" href="/dashboard/settings">⚙ Account settings</a><button role="menuitem" type="button" onClick={signOut}>Log out</button></div>}</div></header>
}