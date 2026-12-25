import type { Locator, Page } from '@playwright/test';
import { expect } from './fixtures';

export async function addPedal(
  page: Page,
  category: string,
  model: string | RegExp
): Promise<void> {
  await page.getByRole('button', { name: 'Add new effect' }).click();
  await page.getByRole('menuitem', { name: category, exact: true }).click();
  await page.getByRole('menuitem', { name: model }).click();
  await expect(page.getByRole('menuitem', { name: model })).toHaveCount(0);
}

export function knob(scope: Page | Locator, label: string): Locator {
  return scope.getByLabel(label, { exact: true });
}

export async function saveNewPreset(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Save preset' }).click();
  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Name', { exact: true }).fill(name);
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

export async function selectPreset(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Presets' }).click();
  await page.getByRole('menuitemradio', { name, exact: true }).click();
  await expect(
    page.getByRole('menuitemradio', { name, exact: true })
  ).toHaveCount(0);
}

export async function dragPedal(
  page: Page,
  source: Locator,
  target: Locator
): Promise<void> {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();

  if (!(sourceBox && targetBox)) {
    throw new Error('Cannot drag a pedal without a bounding box');
  }

  await page.mouse.move(sourceBox.x + 5, sourceBox.y + 5);
  await page.mouse.down();
  await page.mouse.move(sourceBox.x + 35, sourceBox.y + 25, { steps: 5 });
  await page.mouse.move(
    targetBox.x + targetBox.width - 10,
    targetBox.y + targetBox.height / 2,
    { steps: 15 }
  );
  await page.mouse.up();
}
