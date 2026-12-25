import { expect, test } from './fixtures';
import { addPedal, knob, saveNewPreset, selectPreset } from './helpers';

test.describe('Presets', () => {
  test('saves a new preset and restores the board after reload', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');

    const pedalSwitch = page
      .getByRole('button', { name: 'Toggle effect' })
      .filter({ hasText: 'OverDrive' });
    const level = knob(page, 'LEVEL');

    await expect(pedalSwitch).toHaveAttribute('aria-pressed', 'false');
    await pedalSwitch.click();
    await expect(pedalSwitch).toHaveAttribute('aria-pressed', 'true');
    await level.focus();
    await page.keyboard.press('ArrowRight');
    await expect(level).toHaveValue('0.51');

    const bass = knob(page, 'BASS');

    await bass.focus();
    await page.keyboard.press('ArrowRight');
    await expect(bass).toHaveValue('0.5');

    await page.getByRole('button', { name: 'Select cabinet model' }).click();
    await page
      .getByRole('menuitemradio')
      .filter({ hasText: 'Friender Winner' })
      .click();
    await expect(page.getByRole('heading', { name: 'Winner' })).toBeVisible();

    const cabinetSwitch = page.getByRole('button', { name: 'Toggle cabinet' });

    await expect(cabinetSwitch).toHaveAttribute('aria-pressed', 'true');
    await cabinetSwitch.click();
    await expect(cabinetSwitch).toHaveAttribute('aria-pressed', 'false');

    await saveNewPreset(page, 'My tone');
    await expect(
      page.getByText('New preset added successfully!')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Presets' }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'My tone', exact: true })
    ).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('menuitemradio', { name: 'My tone', exact: true })
    ).toHaveCount(0);

    await page.reload();

    const restoredSwitch = page
      .getByRole('button', { name: 'Toggle effect' })
      .filter({ hasText: 'OverDrive' });

    await expect(restoredSwitch).toBeVisible();
    await expect(restoredSwitch).toHaveAttribute('aria-pressed', 'true');
    await expect(knob(page, 'LEVEL')).toHaveValue('0.51');
    await expect(knob(page, 'BASS')).toHaveValue('0.5');
    await expect(page.getByRole('heading', { name: 'Winner' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Toggle cabinet' })
    ).toHaveAttribute('aria-pressed', 'false');

    await page.getByRole('button', { name: 'Presets' }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'My tone', exact: true })
    ).toHaveAttribute('aria-checked', 'true');
  });

  test('updates the current preset and restores it after resetting the board', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');
    await saveNewPreset(page, 'Tone A');

    const level = knob(page, 'LEVEL');

    await level.focus();
    await page.keyboard.press('ArrowRight');
    await expect(level).toHaveValue('0.51');

    await page.getByRole('button', { name: 'Save preset' }).click();
    await expect(page.getByText('Preset updated successfully!')).toBeVisible();

    await page.getByRole('button', { name: 'New preset' }).click();
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();

    await selectPreset(page, 'Tone A');
    await expect(
      page
        .getByRole('button', { name: 'Toggle effect' })
        .filter({ hasText: 'OverDrive' })
    ).toBeVisible();
    await expect(knob(page, 'LEVEL')).toHaveValue('0.51');

    await page.getByRole('button', { name: 'Presets' }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'Tone A', exact: true })
    ).toHaveCount(1);
  });

  test('deletes the current preset and returns to the default board', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');
    await saveNewPreset(page, 'Tone A');

    await page.getByRole('button', { name: 'Delete preset' }).click();
    await expect(page.getByText('Preset deleted successfully!')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Toggle effect' })
    ).toHaveCount(0);
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Delete preset' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Presets' }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'Tone A', exact: true })
    ).toHaveCount(0);
    await expect(
      page.getByRole('menuitemradio', { name: 'Default', exact: true })
    ).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');

    await page.reload();
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();
    await page.getByRole('button', { name: 'Presets' }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'Tone A', exact: true })
    ).toHaveCount(0);
  });

  test('selects presets with number keys and ignores digits typed in inputs', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');
    await saveNewPreset(page, 'Tone A');

    await page.getByRole('button', { name: 'New preset' }).click();
    await addPedal(page, 'Delay', 'JOSS Delay JDM-2');
    await saveNewPreset(page, 'Tone B');

    await page.getByRole('heading', { name: 'JS Rocks' }).click();
    const pedalSwitches = page.getByRole('button', { name: 'Toggle effect' });

    await page.keyboard.press('1');
    await expect(pedalSwitches).toHaveCount(1);
    await expect(pedalSwitches).toContainText('OverDrive');

    await page.keyboard.press('2');
    await expect(pedalSwitches).toHaveCount(1);
    await expect(pedalSwitches).toContainText('Delay');

    await page.keyboard.press('0');
    await expect(pedalSwitches).toHaveCount(0);
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();

    await page.getByRole('button', { name: 'Save preset' }).click();

    const dialog = page.getByRole('dialog');
    const name = dialog.getByLabel('Name', { exact: true });

    await name.fill('Tone');
    await name.press('1');
    await expect(name).toHaveValue('Tone1');
    await expect(pedalSwitches).toHaveCount(0);
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  });
});
