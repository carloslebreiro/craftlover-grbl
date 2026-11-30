# Install

CraftLover GRBL runs on **Windows 10 and 11** (64-bit). It is free, needs no account and works without an internet connection.

## 1. Download

[Download CraftLover-GRBL-Setup.exe](https://github.com/craft-lover-lab/craftlover-grbl/releases/latest/download/CraftLover-GRBL-Setup.exe) (always the latest version). Older versions and release notes are on the [releases page](https://github.com/craft-lover-lab/craftlover-grbl/releases).

::: info Windows may warn you
The installer is not code-signed yet, so Windows SmartScreen can show "Windows protected your PC". Click **More info → Run anyway**. The source code is public on GitHub, and you can build the installer yourself.
:::

## 2. Install the USB driver

Most GRBL boards use a **CH340** or **CP210x** USB chip. Windows 10/11 usually installs the driver by itself. If the machine does not show up as a COM port in the app, install the driver from your laser maker's site.

## 3. First start

The first time the app opens, a short setup wizard asks:

1. **Language**: English, Tiếng Việt, Español or Deutsch.
2. **Machine**: pick your laser from the [list](./machines), or choose *Other (GRBL)* and type the work area.
3. **Connect** (optional): plug in the USB cable, turn the machine on and click **Connect**. The app reads the work area (`$130`/`$131`), S max (`$30`) and laser mode (`$32`) from GRBL. If laser mode is off, it offers to turn it on.

You can change all of this later in **Laser → Machine settings**, and add more machines from **Laser → Machine → Add machine…**

## 4. Updates

The app checks for a new version when it starts (you can turn this off) and from **Help → Check for updates…**. A **⬆ Update** button appears at the top right when there is one. Updates download in the background; click **Restart and install** when it suits you. It is never installed while a job runs.

## Next

Follow [Your first job](./first-job) to cut and engrave your first piece.

::: danger Safety
Never leave a running laser alone, wear glasses made for your laser's wavelength, and keep a fire extinguisher close.
:::
