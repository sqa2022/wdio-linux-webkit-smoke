# WebdriverIO with Epiphany and Cog

An independent WebDriver smoke test for two Linux WebKit browsers. Each job starts its distribution's WebDriver server on loopback. The client loads an inline page, clicks a button, reads the updated DOM and checks the running browser executable independently of the capabilities returned by the driver.

The GitHub Actions workflow installs the Ubuntu packages and runs `check-browser.sh` as the regular runner user. No credentials or external sites are used by the browser test.
