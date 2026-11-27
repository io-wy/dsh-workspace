/** Editable launch links for services deployed beside DSH. */
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import { ServiceLinksStore } from './service-links.ts';
export declare const SERVICES_NS = "sessionBoardServices";
export declare const servicesZh: {
    readonly launcher: "服务部署";
    readonly title: "服务部署";
    readonly subtitle: "你部署服务，在这里填写地址并打开服务界面。";
    readonly addressHint: "Magpie 通过 DSH 转发，在右侧页面登录和操作；从其他电脑访问 DSH 也可以使用。";
    readonly add: "添加服务";
    readonly name: "服务名";
    readonly url: "访问地址";
    readonly urlHint: "例如 http://192.168.1.10:8080，请填写实际部署地址。";
    readonly save: "保存";
    readonly saved: "已保存";
    readonly cancel: "取消";
    readonly edit: "编辑 {name}";
    readonly configure: "设置 {name} 地址";
    readonly remove: "删除 {name}";
    readonly removed: "已删除";
    readonly open: "打开 {name}";
    readonly back: "返回服务列表";
    readonly refresh: "刷新服务";
    readonly unset: "尚未设置访问地址";
    readonly empty: "还没有服务入口。";
    readonly 'error.name': "请填写服务名。";
    readonly 'error.url': "请填写完整的 HTTP/HTTPS 地址，或 Magpie 的 DSH 转发路径。";
    readonly 'error.duplicate': "这个服务名已经存在。";
    readonly 'error.storage': "无法保存到浏览器本地存储，请检查浏览器设置后重试。";
};
export declare const servicesEn: Record<keyof typeof servicesZh, string>;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        sessionBoardServices: keyof typeof servicesZh;
    }
}
type ServicesPanelProps = PropsRuntime<'main', 'service-links'> & PropsLocale<typeof SERVICES_NS> & {
    readonly services: ServiceLinksStore;
};
export declare function ServicesPanel({ services, t }: ServicesPanelProps): import("react").JSX.Element;
export {};
