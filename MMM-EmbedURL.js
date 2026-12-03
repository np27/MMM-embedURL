/* MagicMirror²
 * Module: MMM-EmbedURL
 *
 * By Tom Hirschberger
 * MIT Licensed.
 * 
 * Modified for performance and dashboard card styling
 */
Module.register("MMM-EmbedURL", {

	defaults: {
		basicElementType: "div",
		embedElementType: "iframe",
		updateInterval: 60,
		animationSpeed: 500,
		positions: "tie",
		attributes: [
			"frameborder=0"
		],
		imgDecodeCheckInterval: -1,
		updateDomOnResume: true,
		// New options for dashboard card styling
		useDashboardStyle: true,
		dashboardTitle: "",
		dashboardSubtitle: "",
		dashboardAccent: "green", // "green", "blue", "amber", "purple"
		dashboardWidth: "430px",
		dashboardPanel: true,
		// Performance: only reload iframe if URL actually changes
		smartReload: true,
		// Cache busting for dynamic content like immichframe
		cacheBustInterval: 0, // 0 = disabled, otherwise seconds
	},

	suspend() {
		const self = this
		self.resetTimer(-1, false)
		self.clearIframeTimers()
	},

	resume() {
		const self = this
		self.resetTimer(self.config.updateInterval, self.config.updateDomOnResume)
	},

	getScripts() {
		return [this.file("node_modules/@iconify/iconify/dist/iconify.min.js")]
	},

	getStyles() {
		return ["font-awesome.css", "embedURL.css"]
	},

	htmlToElement(theString) {
		const template = document.createElement("template")
		theString = theString.trim()
		template.innerHTML = theString
		return template.content.firstChild
	},

	getTitleElement(subConfig, additionalClasses) {
		const self = this
		if (subConfig != null) {
			const titleElement = document.createElement(self.config.basicElementType)
			if (Array.isArray(subConfig)) {
				titleElement.classList.add("titleWrapper")

				let idx = 0
				for (const curTitle of subConfig) {
					const curTitleElement = document.createElement(self.config.basicElementType)
					curTitleElement.appendChild(self.htmlToElement(String(curTitle)))
					curTitleElement.classList.add("title")
					curTitleElement.classList.add(`title${idx}`)
					additionalClasses.forEach(element => curTitleElement.classList.add(element))
					titleElement.appendChild(curTitleElement)
					idx += 1
				}
			} else {
				titleElement.classList.add("title")
				titleElement.appendChild(self.htmlToElement(String(subConfig)))
			}

			additionalClasses.forEach(element => titleElement.classList.add(element))

			return titleElement
		} else {
			return null
		}
	},

	getFontIconElement(subConfig, additionalClasses) {
		const self = this
		if (subConfig != null) {
			let fontIconElement = null
			if (Array.isArray(subConfig)) {
				fontIconElement = document.createElement(self.config.basicElementType)
				fontIconElement.classList.add("iconWrapper")

				let idx = 0
				for (const curIcon of subConfig) {
					let curIconElement
					if (curIcon.startsWith("fa ")) {
						curIconElement = document.createElement("i")
						curIcon.split(" ").forEach(element => curIconElement.classList.add(element))
						curIconElement.setAttribute("aria-hidden", "true")
					} else {
						curIconElement = document.createElement("span")
						curIconElement.classList.add("iconify-inline")
						curIconElement.setAttribute("data-icon", curIcon)
					}
					curIconElement.classList.add("fontIcon")
					curIconElement.classList.add(`fontIcon${idx}`)
					additionalClasses.forEach(element => curIconElement.classList.add(element))
					fontIconElement.appendChild(curIconElement)
					idx += 1
				}
			} else {
				if (subConfig.startsWith("fa ")) {
					fontIconElement = document.createElement("i")
					subConfig.split(" ").forEach(element => fontIconElement.classList.add(element))
					fontIconElement.setAttribute("aria-hidden", "true")
				} else {
					fontIconElement = document.createElement("span")
					fontIconElement.classList.add("iconify-inline")
					fontIconElement.setAttribute("data-icon", subConfig)
				}
				fontIconElement.classList.add("fontIcon")
			}

			additionalClasses.forEach(element => fontIconElement.classList.add(element))

			return fontIconElement
		} else {
			return null
		}
	},

	getImgIconElement(subConfig, additionalClasses) {
		const self = this
		if (subConfig != null) {
			let imgIconElement = null
			if (Array.isArray(subConfig)) {
				imgIconElement = document.createElement(self.config.basicElementType)
				imgIconElement.classList.add("iconWrapper")

				let idx = 0
				for (const curIcon of subConfig) {
					const curIconElement = document.createElement("img")
					curIconElement.setAttribute("src", curIcon)
					curIconElement.classList.add("imgIcon")
					curIconElement.classList.add(`imgIcon${idx}`)
					if (curIcon.endsWith(".svg")) {
						curIconElement.classList.add("svgIcon")
					}
					additionalClasses.forEach(element => curIconElement.classList.add(element))
					imgIconElement.appendChild(curIconElement)
					idx += 1
				}
			} else {
				imgIconElement = document.createElement("img")
				imgIconElement.setAttribute("src", subConfig)
				imgIconElement.classList.add("imgIcon")
				if (subConfig.endsWith(".svg")) {
					imgIconElement.classList.add("svgIcon")
				}
			}

			additionalClasses.forEach(element => imgIconElement.classList.add(element))

			return imgIconElement
		} else {
			return null
		}
	},

	getEmbedElement(subConfig, additionalClasses, attributes, embedElementType, appendTimestamp, imgDecodeCheckInterval) {
		const self = this
		if (subConfig != null) {
			const embedElement = document.createElement(embedElementType)
			if ((embedElementType === "img") && (imgDecodeCheckInterval > 0)) {
				self.imgs.push([embedElement, imgDecodeCheckInterval])
			}

			let src = subConfig
			if ((typeof appendTimestamp !== "undefined") && appendTimestamp) {
				const url = new URL(subConfig)
				url.searchParams.append("timestamp", Math.floor(Date.now() / 1000))
				src = url.toString()
			}

			if (attributes != null) {
				for (const curAttribute of attributes) {
					if (curAttribute.indexOf("=") > 0) {
						const attArray = curAttribute.split("=")
						const key = attArray[0]
						let value = ""
						if (typeof attArray[1] !== "undefined") {
							value = attArray[1]
						}
						embedElement.setAttribute(key.trim(), value.trim())
					} else {
						embedElement.setAttribute(curAttribute.trim(), "")
					}
				}
			}
			embedElement.classList.add("embeded")
			additionalClasses.forEach(element => embedElement.classList.add(element))

			// Store original src for smart reload comparison
			embedElement.dataset.originalSrc = src
			embedElement.setAttribute("src", src)

			return embedElement
		} else {
			return null
		}
	},

	getWrapperElement(subConfig, fallbackPositions, fallbackAttributes, fallbackEmbedElementType, fallbackAppendTimestamp, fallbackImgDecodeCheckInterval, depth = 0) {
		if (subConfig != null) {
			const self = this

			if ((subConfig.profiles || null) != null) {
				if (!subConfig.profiles.includes(self.currentProfile)) {
					return null
				}
			}

			const classes = []
			const subClasses = subConfig.classes || null

			if (subClasses != null) {
				subClasses.split(" ").forEach(curClass => classes.push(curClass))
			}

			let positions = subConfig.positions || null
			if (positions == null) {
				positions = fallbackPositions
			}

			let attributes = subConfig.attributes || null
			if (attributes == null) {
				attributes = fallbackAttributes
			}

			let embedElementType = subConfig.embedElementType || null
			if (embedElementType == null) {
				embedElementType = fallbackEmbedElementType
			}

			let appendTimestamp
			if (typeof subConfig.appendTimestamp !== "undefined") {
				appendTimestamp = subConfig.appendTimestamp
			} else {
				appendTimestamp = fallbackAppendTimestamp
			}

			let imgDecodeCheckInterval
			if (typeof subConfig.imgDecodeCheckInterval !== "undefined") {
				imgDecodeCheckInterval = subConfig.imgDecodeCheckInterval * 1000
			} else {
				imgDecodeCheckInterval = fallbackImgDecodeCheckInterval
			}

			const wrapper = document.createElement(self.config.basicElementType)
			wrapper.classList.add("embededWrapper")
			wrapper.classList.add(`embededWrapper${depth}`)
			classes.forEach(element => wrapper.classList.add(element))

			const titleElement = self.getTitleElement(subConfig.title || null, classes)

			const fontIconElement = self.getFontIconElement(subConfig.fontIcon || null, classes)

			const imgIconElement = self.getImgIconElement(subConfig.imgIcon || null, classes)

			const embedConfig = subConfig.embed || null
			let embedElement = null
			if (embedConfig != null) {
				if (Array.isArray(embedConfig)) {
					embedElement = document.createElement(self.config.basicElementType)
					embedElement.classList.add("embededSubWrapper")
					embedElement.classList.add(`embededSubWrapper${depth}`)
					classes.forEach(element => embedElement.classList.add(element))

					for (let idx = 0; idx < embedConfig.length; idx++) {
						const curEmbed = embedConfig[idx]
						let curEmbedElement = null
						if (typeof curEmbed === "string") {
							curEmbedElement = self.getEmbedElement(curEmbed, classes, attributes, embedElementType, appendTimestamp, imgDecodeCheckInterval)
						} else {
							curEmbedElement = self.getWrapperElement(curEmbed || null, positions, attributes, embedElementType, appendTimestamp, imgDecodeCheckInterval, depth + 1)
						}
						if (curEmbedElement != null) {
							embedElement.appendChild(curEmbedElement)
						}
					}
				} else {
					embedElement = self.getEmbedElement(embedConfig, classes, attributes, embedElementType, appendTimestamp, imgDecodeCheckInterval)
				}
			}

			let atLeastOneAdded = false
			const curWrapper = wrapper
			let iconElement = fontIconElement
			if (imgIconElement !== null) {
				iconElement = imgIconElement
			}

			for (const posChar of positions) {
				if (posChar === "t") {
					if (titleElement != null) {
						atLeastOneAdded = true
						curWrapper.appendChild(titleElement)
					}
				} else if (posChar === "i") {
					if (iconElement != null) {
						atLeastOneAdded = true
						curWrapper.appendChild(iconElement)
					}
				} else if (posChar === "e") {
					if (embedElement != null) {
						atLeastOneAdded = true
						curWrapper.appendChild(embedElement)
					}
				} else {
					Log.log("UNKNOWN CHARACTER")
				}
			}

			if (atLeastOneAdded) {
				return wrapper
			} else {
				return null
			}
		} else {
			return null
		}
	},

	// Build the dashboard card wrapper
	buildDashboardCard() {
		const self = this
		const card = document.createElement("div")
		card.className = "embed-dashboard-card emb-panel"
		
		// Set CSS custom properties for theming
		const accentColors = {
			green: { primary: "#34c98d", soft: "rgba(52, 201, 141, 0.12)", edge: "rgba(52, 201, 141, 0.16)" },
			blue: { primary: "#3a86ff", soft: "rgba(58, 134, 255, 0.12)", edge: "rgba(58, 134, 255, 0.16)" },
			amber: { primary: "#f2a33c", soft: "rgba(242, 163, 60, 0.12)", edge: "rgba(242, 163, 60, 0.16)" },
			purple: { primary: "#a78bfa", soft: "rgba(167, 139, 250, 0.12)", edge: "rgba(167, 139, 250, 0.16)" }
		}
		const accent = accentColors[self.config.dashboardAccent] || accentColors.green
		
		card.style.setProperty("--emb-panel-top", "rgba(16, 38, 36, 0.94)")
		card.style.setProperty("--emb-panel-bottom", "rgba(8, 20, 22, 0.96)")
		card.style.setProperty("--emb-tile", "rgba(255, 255, 255, 0.035)")
		card.style.setProperty("--emb-line", "rgba(255, 255, 255, 0.08)")
		card.style.setProperty("--emb-accent", accent.primary)
		card.style.setProperty("--emb-accent-soft", accent.soft)
		card.style.setProperty("--emb-edge", accent.edge)
		card.style.setProperty("--emb-text", "#eef3fa")
		card.style.setProperty("--emb-muted", "#94a4ba")
		card.style.setProperty("--emb-radius", "12px")
		card.style.setProperty("--emb-width", self.config.dashboardWidth)
		card.style.setProperty("--emb-pad", "10px 12px")

		// Header
		if (self.config.dashboardTitle || self.config.dashboardSubtitle) {
			const header = document.createElement("div")
			header.className = "emb-dashboard-header"
			
			if (self.config.dashboardTitle) {
				const title = document.createElement("div")
				title.className = "emb-dashboard-title"
				title.textContent = self.config.dashboardTitle
				header.appendChild(title)
			}
			
			if (self.config.dashboardSubtitle) {
				const subtitle = document.createElement("div")
				subtitle.className = "emb-dashboard-subtitle"
				subtitle.textContent = self.config.dashboardSubtitle
				header.appendChild(subtitle)
			}
			
			card.appendChild(header)
		}

		// Content area for iframe
		const content = document.createElement("div")
		content.className = "emb-dashboard-content"
		card.appendChild(content)

		return { card, content }
	},

	getDom() {
		const self = this
		console.log(self.name + ": UPDATE DOM")

		// Clear image decode timers
		for (let imgIdx = 0; imgIdx < self.imgsTimeouts.length; imgIdx++) {
			clearTimeout(self.imgsTimeouts[imgIdx])
		}
		self.imgsTimeouts = []
		self.imgs = []

		let wrapper
		
		if (self.config.useDashboardStyle && self.config.embed) {
			// Dashboard card mode - build once, update content
			if (!self.dashboardCard) {
				const { card, content } = self.buildDashboardCard()
				self.dashboardCard = card
				self.dashboardContent = content
				wrapper = card
			} else {
				wrapper = self.dashboardCard
			}

			// Get or create the embed element
			const embedConfig = Array.isArray(self.config.embed) ? self.config.embed[0] : self.config.embed
			const embedUrl = typeof embedConfig === "string" ? embedConfig : (embedConfig.embed || embedConfig)
			
			// Smart reload: only update iframe src if URL changed
			if (self.config.smartReload && self.currentIframe) {
				const currentSrc = self.currentIframe.getAttribute("src")
				const newSrc = self.buildEmbedSrc(embedUrl)
				if (currentSrc !== newSrc) {
					self.currentIframe.setAttribute("src", newSrc)
				}
			} else {
				// Create new iframe
				const iframe = document.createElement("iframe")
				iframe.className = "embeded emb-dashboard-iframe"
				iframe.setAttribute("frameborder", "0")
				iframe.setAttribute("allowfullscreen", "")
				iframe.setAttribute("src", self.buildEmbedSrc(embedUrl))
				
				// Clear content and append new iframe
				self.dashboardContent.innerHTML = ""
				self.dashboardContent.appendChild(iframe)
				self.currentIframe = iframe
			}

			// Set up cache busting if enabled
			if (self.config.cacheBustInterval > 0 && self.currentIframe) {
				self.setupCacheBusting(self.currentIframe, embedUrl)
			}
		} else {
			// Original mode
			wrapper = self.getWrapperElement(self.config, self.config.positions, self.config.attributes, self.config.embedElementType, self.config.imgDecodeCheckInterval * 1000, 0)
			if (wrapper == null) {
				wrapper = document.createElement(self.config.basicElementType)
			}
			wrapper.classList.add("embed")
			wrapper.classList.add("rootWrapper")

			for (let imgIdx = 0; imgIdx < self.imgs.length; imgIdx++) {
				self.checkImgSrc(imgIdx)
			}
		}

		return wrapper
	},

	buildEmbedSrc(url) {
		const self = this
		let src = url
		if (self.config.appendTimestamp) {
			const urlObj = new URL(url)
			urlObj.searchParams.append("timestamp", Math.floor(Date.now() / 1000))
			src = urlObj.toString()
		}
		return src
	},

	setupCacheBusting(iframe, baseUrl) {
		const self = this
		if (self.cacheBustTimer) {
			clearInterval(self.cacheBustTimer)
		}
		self.cacheBustTimer = setInterval(() => {
			if (iframe && iframe.contentWindow) {
				const newSrc = self.buildEmbedSrc(baseUrl)
				iframe.setAttribute("src", newSrc)
			}
		}, self.config.cacheBustInterval * 1000)
	},

	clearIframeTimers() {
		const self = this
		if (self.cacheBustTimer) {
			clearInterval(self.cacheBustTimer)
			self.cacheBustTimer = null
		}
	},

	async checkImgSrc(imgIdx) {
		const self = this
		const imgElement = self.imgs[imgIdx][0]
		try {
			await imgElement.decode()
		} catch {
			Log.log(`Image with idx: ${imgIdx} has an undecodeable URL. Refreshing it!`)
			const src = imgElement.src
			imgElement.src = ""
			imgElement.src = src
		}

		self.imgsTimeouts[imgIdx] = setTimeout(() => {
			self.checkImgSrc(imgIdx)
		}, self.imgs[imgIdx][1])
	},

	start() {
		const self = this
		self.currentProfile = null
		self.imgs = []
		self.imgsTimeouts = []
		self.dashboardCard = null
		self.dashboardContent = null
		self.currentIframe = null
		self.cacheBustTimer = null

		const curClasses = []
		const classConfig = self.config.classes || null

		if (classConfig !== null) {
			classConfig.split(" ").forEach(curClass => curClasses.push(curClass))
		}

		self.classes = curClasses

		self.sendSocketNotification("CONFIG", self.config)

		self.resetTimer(self.config.updateInterval, true)
	},

	resetTimer(interval, updateDom) {
		const self = this
		if (self.refreshTimer) {
			clearTimeout(self.refreshTimer)
			self.refreshTimer = null
		}

		if (interval > 0) {
			self.refreshTimer = setTimeout(() => {
				self.resetTimer(interval, true)
			}, interval * 1000)

			if ((!self.hidden) && updateDom) {
				self.updateDom(self.config.animationSpeed)
			}
		}
	},

	notificationReceived(notification, payload) {
		const self = this
		if (notification === "CHANGED_PROFILE") {
			self.currentProfile = payload.to
		}
	}
})