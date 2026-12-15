import { test, expect } from '@playwright/test'

export { test, expect }

let seq = 0
async function openGate(page) {
  await page.goto('/')
  const loginButton = page.getByRole('link', { name: 'Log in' }).first()
  if (await loginButton.isVisible().catch(() => false)) await loginButton.click()
}

export async function login(page) {
  await openGate(page)
  if (await page.getByLabel('Email').isVisible()) {
    await page.getByText('Create account').click()
    await page.getByLabel('Name', { exact: true }).fill('Test learner')
    await page.getByLabel('Email').fill(`learner-${++seq}-${Math.random().toString(36).slice(2, 8)}@example.test`)
    await page.getByLabel('Password', { exact: true }).fill('browser-test-only')
    await page.locator('form button[type=submit]').click()
  }
  await expect(page.getByText('Start focus', { exact: true })).toBeVisible()
}

export async function loginAs(page, email, password = 'browser-test-only') {
  await openGate(page)
  if (await page.getByLabel('Email').isVisible()) {
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.locator('form button[type=submit]').click()
  }
  await expect(page.getByText('Start focus', { exact: true })).toBeVisible()
}

export async function createAccount(page, email) {
  await page.goto('/#settings')
  await page.getByText('Create account').click()
  await page.getByLabel('Name', { exact: true }).fill('Second learner')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('browser-test-only')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByText('Start focus', { exact: true })).toBeVisible()
  await page.goto('/#settings')
  await expect(page.getByLabel('Theme')).toBeVisible()
}

export async function seedStudy(page, study, tasks = '[]') {
  await page.evaluate(async ([study, tasks]) => {
    const current = await (await fetch('/api/workspace', { credentials: 'include' })).json()
    const csrf = decodeURIComponent(document.cookie.match(/(?:^|;\s*)pz_csrf=([^;]+)/)?.[1] || '')
    const res = await fetch('/api/workspace', {
      method: 'PUT', credentials: 'include',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ revision: current?.revision ?? 0, study, tasks, previous: null, placement: null })
    })
    if (!res.ok) throw new Error(`seedStudy failed: ${res.status}`)
  }, [study, tasks])
}
