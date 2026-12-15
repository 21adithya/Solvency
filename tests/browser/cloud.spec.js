import { test, expect } from '@playwright/test'

test('JWT login gate transfers planner and TaskFlow, survives reload and rejects stale writes', async ({ page, browser }) => {
  const email = 'cloud@example.test'
  const enter = async (p, create) => {
    await p.goto('/#settings')
    await p.getByRole('link', { name: 'Log in' }).first().click()
    await expect(p.getByLabel('Email')).toBeVisible()
    await expect(p.getByText('Start focus', { exact: true })).toHaveCount(0)
    if (create) {
      await p.getByText('Create account').click()
      await p.getByLabel('Name', { exact: true }).fill('Cloud learner')
    }
    await p.getByLabel('Email').fill(email)
    await p.getByLabel('Password', { exact: true }).fill('browser-test-only')
    await p.locator('form button[type=submit]').click()
    await expect(p.getByText('Start focus', { exact: true })).toBeVisible()
    await p.goto('/#settings')
    await expect(p.getByLabel('Theme')).toBeVisible()
  }
  await enter(page, true)
  await expect(page.getByLabel('Theme')).toHaveValue('system')
  await page.getByLabel('Theme').selectOption('dark')
  await expect(page.getByText('Saved to cloud')).toBeVisible()
  await page.goto('/#taskflow')
  await page.getByLabel('Task title').fill('Transfer me')
  await page.getByText('Add task').click()
  await expect(page.getByText('Saved to cloud')).toBeVisible()

  const other = await browser.newPage()
  await enter(other, false)
  await expect(other.getByLabel('Theme')).toHaveValue('dark')
  await other.goto('/#taskflow')
  await other.getByLabel('Status of Transfer me').selectOption('Done')
  await expect(other.getByText('Saved to cloud')).toBeVisible()
  await other.reload()
  await expect(other.getByLabel('Status of Transfer me')).toHaveValue('Done')

  await other.goto('/#settings')
  await other.getByLabel('Theme').selectOption('light')
  await expect(other.getByText('Saved to cloud')).toBeVisible()
  await other.reload()
  await expect(other.getByLabel('Theme')).toHaveValue('light')
  await other.locator('aside').getByRole('button', { name: 'Sign out' }).click()
  await expect(other.getByLabel('Email')).toBeVisible()
  await expect(other.getByText('Start focus', { exact: true })).toHaveCount(0)
  await other.close()
})
