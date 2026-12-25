import { expect, test } from './fixtures';
import { addPedal, knob } from './helpers';

test.describe('Stage', () => {
  test('loads the stage with the default amp and an empty pedalboard', async ({
    page
  }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/stage$/);
    await expect(page.getByRole('heading', { name: 'JS Rocks' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'JCM800' })).toBeVisible();

    for (const label of ['MASTER', 'VOLUME', 'BASS', 'MID', 'TREBLE']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    for (const name of [
      'Presets',
      'New preset',
      'Save preset',
      'Connect instrument',
      'Select cabinet model',
      'Toggle cabinet',
      'Add new effect'
    ]) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }

    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Toggle effect' })
    ).toHaveCount(0);
  });

  test('adds and removes a pedal from the add-effect menu', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');

    const pedalSwitch = page
      .getByRole('button', { name: 'Toggle effect' })
      .filter({ hasText: 'OverDrive' });

    await expect(pedalSwitch).toBeVisible();
    await expect(page.getByText(/No effects in you pedalboard/)).toHaveCount(0);

    await pedalSwitch.hover();
    await page.getByRole('button', { name: 'Remove effect' }).click();

    await expect(pedalSwitch).toHaveCount(0);
    await expect(page.getByText(/No effects in you pedalboard/)).toBeVisible();
  });

  test('toggles a pedal and the cabinet bypass state', async ({ page }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');

    const pedalSwitch = page
      .getByRole('button', { name: 'Toggle effect' })
      .filter({ hasText: 'OverDrive' });
    const cabinetSwitch = page.getByRole('button', { name: 'Toggle cabinet' });

    await expect(pedalSwitch).toHaveAttribute('aria-pressed', 'false');
    await pedalSwitch.click();
    await expect(pedalSwitch).toHaveAttribute('aria-pressed', 'true');

    await expect(cabinetSwitch).toHaveAttribute('aria-pressed', 'true');
    await cabinetSwitch.click();
    await expect(cabinetSwitch).toHaveAttribute('aria-pressed', 'false');
  });

  test('changes pedal and amp knobs and selects a cabinet', async ({
    page
  }) => {
    await page.goto('/');
    await addPedal(page, 'Overdrive', 'JOSS OverDrive JOD-3');

    const level = knob(page, 'LEVEL');

    await expect(level).toHaveValue('0.5');
    await page.getByText('LEVEL', { exact: true }).hover();
    await page.mouse.wheel(0, -120);
    await expect(level).toHaveValue('0.49');

    const bass = knob(page, 'BASS');

    await expect(bass).toHaveValue('0');
    await bass.focus();
    await page.keyboard.press('ArrowRight');
    await expect(bass).toHaveValue('0.5');

    await page.getByRole('button', { name: 'Select cabinet model' }).click();
    await page
      .getByRole('menuitemradio')
      .filter({ hasText: 'Friender Winner' })
      .click();

    await expect(page.getByRole('heading', { name: 'Winner' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'JCM800' })).toHaveCount(0);
  });

  test('connects and disconnects the instrument with the fake microphone', async ({
    page
  }) => {
    await page.goto('/');

    const connect = page.getByRole('button', { name: 'Connect instrument' });

    await expect(connect).toHaveAttribute('aria-pressed', 'false');
    await connect.click();

    const disconnect = page.getByRole('button', {
      name: 'Disconnect instrument'
    });

    await expect(disconnect).toBeVisible();
    await expect(disconnect).toHaveAttribute('aria-pressed', 'true');

    const menuToggle = page.getByRole('button', { name: 'Toggle menu' });

    await menuToggle.click();

    const inputDevice = page.getByRole('combobox', { name: 'Input device' });

    await expect(inputDevice).not.toBeEmpty();

    await menuToggle.click();
    await disconnect.click();
    await expect(
      page.getByRole('button', { name: 'Connect instrument' })
    ).toHaveAttribute('aria-pressed', 'false');
  });
});
