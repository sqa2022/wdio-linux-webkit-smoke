# WebdriverIO with Epiphany and Cog

An independent WebDriver smoke test for two Linux WebKit browsers. Each job starts its distribution's WebDriver server on loopback. The client loads an inline page, clicks a button, reads the updated DOM and checks the running browser executable independently of the capabilities returned by the driver.

The GitHub Actions workflow installs the Ubuntu packages and runs `check-browser.sh` as the regular runner user. No credentials or external sites are used by the browser test.

The default jobs use Ubuntu 22.04, where both browsers finished the navigation and native click checks. Epiphany 42.4 can return `no such window` during teardown. The test then checks that the driver has no sessions and rejects the old session ID. Cog 0.12.1 accepts the session deletion normally.

Manual runs can select another Ubuntu release for Epiphany. On Ubuntu 26.04, Epiphany 49.2 under Xvfb opened the page and returned its title, but a native element click returned `unsupported operation`. [Ubuntu 26.04 test log](https://github.com/sqa2022/wdio-linux-webkit-smoke/actions/runs/46744447879/job/142990147130)
