import { Component } from '../types/canvas';

const now = new Date().toISOString();
// 创建示例创意简报组件
export const briefComponent: Component = {
	id: 'comp-brief-001',
	type: 'CreativeBrief',
	position: { x: 100, y: 100 },
	size: { width: 660, height: 320 },
	content: {
	description: '这一瞬间被定格在时光之中，仿佛一切都在轻快地跳跃着。气泡飞舞，色彩闪耀，每一口饮品都诉说着欢乐与清爽的故事。',
	voiceoverScript: {
		defaultLanguageText: '轻轻一口，气泡在舌尖跳舞。\n\n' +
		'甜与酸的完美平衡，就像生活中的小确幸。\n\n' +
		'第一口让你微笑，第二口让你思考，第三口让你爱上它。',
		targetLanguageText: 'Take a gentle sip, feel the bubbles dance on your tongue.\n\n' +
		'The perfect balance of sweet and sour, like little moments of happiness in life.\n\n' +
		'The first sip makes you smile, the second makes you think, the third makes you fall in love.'
	},
	},
	metadata: {
	createdAt: now,
	updatedAt: now,
	aiGenerated: false,
	title: '创意简报示例',
	},
};

// // 创建示例分镜脚本组件
export const storyboardComponent: Component = {
	id: 'comp-storyboard-001',
	type: 'StoryBoard',
	position: { x: 600, y: 100 },
	size: { width: 1346, height: 500 },
	content: {
	segments: [
		{
		index: 1,
		timeRange: '0–3s',
		label: 'Problem Hook',
		visuals: '第一视角，旧支架上的手机在过减速带时飞出，掉在脚垫上',
		voiceover: {
			defaultLanguageText: '每次过减速带，手机都会从支架上掉下来',
			targetLanguageText: 'Every time I go over a speed bump, my phone falls off the holder'
		},
		keyAction: '手机从支架掉落',
		shooting: '第一人称视角，车内拍摄',
		sound: '手机掉落的声音'
		},
		{
		index: 2,
		timeRange: '4–7s',
		label: 'Heighten Tension',
		visuals: '驾驶员频繁低头捡手机，险些发生事故',
		voiceover: {
			defaultLanguageText: '低头捡手机，差点就出事了',
			targetLanguageText: 'Reaching down for the phone, I almost crashed'
		},
		keyAction: '驾驶员低头捡手机',
		shooting: '侧面角度，展现危险场景',
		sound: '急刹车音效'
		},
		{
		index: 3,
		timeRange: '8–13s',
		label: 'Solution Reveal',
		visuals: '展示新款手机支架，演示多种安装方式和稳定性',
		voiceover: {
			defaultLanguageText: '直到我发现了这款手机支架，再也不用担心手机掉落',
			targetLanguageText: 'Until I found this phone holder, no more worrying about drops'
		},
		keyAction: '安装新支架并测试稳定性',
		shooting: '产品特写+使用场景',
		sound: '轻快的背景音乐'
		},
		{
		index: 4,
		timeRange: '14–18s',
		label: 'CTA',
		visuals: '展示产品购买链接和优惠信息',
		voiceover: {
			defaultLanguageText: '现在下单立享8折优惠，让驾驶更安全',
			targetLanguageText: '20% off now, make your drive safer'
		},
		keyAction: '显示购买按钮',
		shooting: '产品正面特写',
		sound: '提示音效',
		notes: '记得添加购买链接'
		}
	]
	},
	metadata: {
	createdAt: now,
	updatedAt: now,
	aiGenerated: false,
	title: '分镜脚本示例',
	},
};

// 创建分镜视频组件示例
export const storyboardVideoComponent: Component = {
	id: 'comp-storyboard-video-001',
	type: 'StoryBoardVideo',
	position: { x: 600, y: 100 },
	size: { width: 896, height: 500 },
	content: {
	videoList: [
		{
		src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
		alt: '分镜视频片段1',
		fit: 'contain',
		},
		{
		src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
		alt: '分镜视频片段2',
		fit: 'contain',
		},
		{
		src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
		alt: '分镜视频片段3',
		fit: 'contain',
		},
		{
		src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
		alt: '分镜视频片段4',
		fit: 'contain',
		},
	],
	},
	metadata: {
	createdAt: now,
	updatedAt: now,
	aiGenerated: false,
	title: '分镜视频示例',
	},
};