/**
 * 轻量事件总线：on / off / emit。
 */
export default class EventEmitter {
    constructor() {
        this._listeners = Object.create(null);
    }

    /**
     * 绑定事件。
     * @param {string} event 事件名：click / hover / legendselectchanged 等
     * @param {(payload: object) => void} cb
     * @returns {this}
     */
    on(event, cb) {
        if (typeof cb !== "function") return this;
        (this._listeners[event] || (this._listeners[event] = [])).push(cb);
        return this;
    }

    /**
     * 解绑事件；不传回调时解绑该事件全部监听。
     * @param {string} event
     * @param {(payload: object) => void} [cb]
     * @returns {this}
     */
    off(event, cb) {
        if (!this._listeners[event]) return this;
        if (!cb) {
            delete this._listeners[event];
            return this;
        }
        this._listeners[event] = this._listeners[event].filter((fn) => fn !== cb);
        return this;
    }

    /**
     * 触发事件。
     * @param {string} event
     * @param {object} payload
     * @returns {this}
     */
    emit(event, payload) {
        const handlers = this._listeners[event];
        if (!handlers) return this;
        for (const cb of handlers.slice()) {
            try {
                cb(payload);
            } catch (err) {
                console.error("[@vislite/chart] 事件回调执行异常：", err);
            }
        }
        return this;
    }
}
