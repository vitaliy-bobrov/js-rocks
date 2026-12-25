import { expect, test } from './fixtures';
import { addPedal, dragPedal, saveNewPreset, selectPreset } from './helpers';

test.describe('Pedalboard order', () => {
  test('reorders pedals by dragging and keeps the order after reload', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');
    await addPedal(page, 'Delay', 'JOSS Delay JDM-2');

    const pedalSwitches = page.getByRole('button', { name: 'Toggle effect' });

    await expect(pedalSwitches).toHaveCount(2);
    await expect(pedalSwitches.nth(0)).toContainText('OverDrive');
    await expect(pedalSwitches.nth(1)).toContainText('Delay');

    await dragPedal(
      page,
      pedalSwitches.filter({ hasText: 'OverDrive' }),
      pedalSwitches.filter({ hasText: 'Delay' })
    );

    await expect(pedalSwitches.nth(0)).toContainText('Delay');
    await expect(pedalSwitches.nth(1)).toContainText('OverDrive');

    await saveNewPreset(page, 'Order');
    await page.reload();

    await expect(pedalSwitches).toHaveCount(2);
    await expect(pedalSwitches.nth(0)).toContainText('Delay');
    await expect(pedalSwitches.nth(1)).toContainText('OverDrive');

    await page.getByRole('button', { name: 'New preset' }).click();
    await expect(pedalSwitches).toHaveCount(0);

    await selectPreset(page, 'Order');
    await expect(pedalSwitches).toHaveCount(2);
    await expect(pedalSwitches.nth(0)).toContainText('Delay');
    await expect(pedalSwitches.nth(1)).toContainText('OverDrive');
  });
});
