import { readFileSync } from "node:fs";
import { Converter } from "opencc-js/cn2t";

const convert = Converter({ from: "cn", to: "tw" });
export function traditional(text) {
  // Company names and ticket subjects must match the originals accepted by the sites.
  return convert(text)
    .replaceAll("鯨魚網絡科技(香港)有限公司", "鲸鱼网络科技(香港)有限公司")
    .replaceAll("「隱私請求」", "「隐私请求」").replaceAll("「協議通知」", "「协议通知」")
    .replaceAll("賬戶", "帳戶").replaceAll("賬號", "帳號").replaceAll("登錄", "登入")
    .replaceAll("鏈接", "連結").replaceAll("賬單", "帳單").replaceAll("麵板", "面板")
    .replaceAll("週歲", "周歲").replaceAll("打印或另存", "列印或另存");
}

export const languages = [
  { lang: "zh-CN", prefix: "", label: "简体中文" },
  { lang: "zh-Hant", prefix: "/zh-hant", label: "繁體中文" },
  { lang: "en-GB", prefix: "/en-gb", label: "English (UK)" },
];
const text = {
  privacy: {
    title: "隐私政策",
    description: "Whale Network 隐私政策：我们收集哪些信息、为何收集、与谁共享、保存多久、如何保护，以及你如何访问、更正或删除这些信息。",
    ogDescription: "Whale Network 隐私政策，版本 1.0，2026 年 11 月 14 日生效。",
    lede: "本隐私政策（又称隐私条款）说明 Whale Network 如何收集、使用、共享、保存与保护你的个人信息，以及你如何行使相关权利。我们希望你清楚知道每一项数据为何被处理。",
    notes: {
      data: "在支持「近期登录设备」的面板，登录时可记录登录时间、IP 地址和 User-Agent，用于显示会话和识别客户端类型。旧会话可能缺少这些字段。列表显示的是有效登录会话，并不表示设备当前在线或所在的位置。",
      cookies: "手动选择的面板外观保存在本机浏览器中，优先于站点默认外观。法律中心单独保存其外观偏好。清除相应的本地存储会移除这些选择。",
    },
  },
  terms: {
    title: "用户服务协议",
    description: "Whale Network 用户服务协议：账户注册、实名认证、订阅与流量、支付与退款、可接受使用规范、责任范围与终止条件。",
    ogDescription: "Whale Network 用户服务协议，版本 1.0，2026 年 11 月 14 日生效。",
    lede: "本协议约定你与 Whale Network 运营主体之间关于账户、订阅、网络接入服务、客户端与支持服务的权利义务。请在注册、下单或使用前完整阅读。",
    notes: {
      subscription: "同一设备可以产生多个登录会话。「近期登录设备」中的会话总数不等于套餐的同时连接数。有关共享带宽、设备限制与异常用量，请参阅<a href=\"/fair-use/\">公平使用原则</a>。",
      billing: "公开套餐页可供访客查阅。购买时请核对下单页面的币种、价格、流量及设备限制。付款后可从订单详情进入支付与订单状态页，核对处理结果。",
    },
  },
  "fair-use": {
    title: "公平使用原则",
    description: "Whale Network 公平使用原则：个人使用、设备与并发限制、共享带宽、异常流量与工单查询。",
    lede: "本页说明用户服务协议中有关个人使用、流量、设备与共享带宽的规则，便于对照套餐和排查问题。具体约定请查阅用户服务协议。",
  },
};
const english = {
  privacy: {
    title: "Privacy Policy",
    description: "How Whale Network collects, uses, shares, retains and protects personal information, and how you can access, correct or delete it.",
    ogDescription: "Whale Network Privacy Policy, version 1.0, effective 14 November 2026.",
    lede: "This Privacy Policy (also known as the Privacy Terms) explains how Whale Network collects, uses, shares, retains and protects your personal information and how you can exercise your rights. We want you to know why each item of data is processed.",
    notes: {
      data: "Where the user panel supports recent sign-ins, it may record the time, IP address and User-Agent when you sign in to display sessions and identify the type of client. Older sessions may lack these details. The list shows valid sessions, not whether a device is online or where it is now.",
      cookies: "Your browser stores your choice of appearance for the user panel on your device. It takes precedence over the site default. The Legal Centre stores its own appearance setting separately. Clearing the relevant local storage removes these choices.",
    },
  },
  terms: {
    title: "User Service Agreement",
    description: "Whale Network’s terms on accounts, identity verification, subscriptions, data allowances, payments, refunds, acceptable use, liability and termination.",
    ogDescription: "Whale Network User Service Agreement, version 1.0, effective 14 November 2026.",
    lede: "This agreement sets out your rights and obligations and those of the Whale Network operator in relation to accounts, subscriptions, network access, clients and support. Please read it in full before registering, placing an order or using the service.",
    notes: {
      subscription: "One device can create several sign-in sessions. The number of sessions under recent sign-ins is not the number of simultaneous connections under your plan. See the <a href=\"/fair-use/\">Fair Use Policy</a> for guidance on shared bandwidth, device limits and unusual usage.",
      billing: "Visitors can view publicly listed plans. When placing an order, check the currency, price, data allowance and device limit on the order page. After paying, open your order details to check the payment and order status.",
    },
  },
  "fair-use": {
    title: "Fair Use Policy",
    description: "Whale Network’s rules on personal use, devices, simultaneous connections, shared bandwidth, unusual traffic and support tickets.",
    lede: "This guide explains the rules on personal use, data, devices and shared bandwidth to help you check your plan and resolve problems. The User Service Agreement sets out the terms in full.",
  },
};

export function* documents() {
  for (const locale of languages) {
    const isEnglish = locale.lang === "en-GB";
    const localise = locale.lang === "zh-Hant" ? traditional : value => value;
    const catalogue = isEnglish ? english : text;
    for (const [slug, meta] of Object.entries(catalogue)) {
      const path = `${locale.prefix}/${slug}/`;
      const file = `documents/${slug}${isEnglish ? ".en-GB" : ""}.html`;
      let content = readFileSync(new URL(file, import.meta.url), "utf8");
      // Keep product guidance distinct from the published, numbered legal clauses.
      for (const [id, note] of Object.entries(meta.notes || {})) {
        const section = content.indexOf(`<section class="section" id="${id}">`);
        const end = content.indexOf("</section>", section);
        if (section < 0 || end < 0) throw new Error(`Missing section ${file}#${id}`);
        const label = isEnglish ? "User panel note" : "面板说明";
        content = `${content.slice(0, end)}  <aside class="product-note"><strong>${label}</strong>${note}</aside>\n          ${content.slice(end)}`;
      }
      const next = slug === "privacy" ? "terms" : slug === "terms" ? "fair-use" : "privacy";
      yield {
        ...locale, slug, path, localise, isEnglish, content: localise(content),
        title: localise(meta.title), lede: localise(meta.lede), description: localise(meta.description),
        ogDescription: localise(meta.ogDescription || meta.description),
        pdf: `/pdf/Whale-Network-${slug}-${locale.lang}.pdf`,
        contact: slug === "terms" ? "general" : "contact",
        next: { path: `${locale.prefix}/${next}/`, title: localise(catalogue[next].title) },
        dates: slug === "fair-use" ? null : { version: "1.0", effective: "2026-11-14", updated: "2026-11-14" },
      };
    }
  }
}
