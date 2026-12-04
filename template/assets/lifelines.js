// Built from web/src/scripts/lifelines.ts by `npm run build:assets`. Do not edit.
(function() {
	var namespaces_default = {
		svg: "http://www.w3.org/2000/svg",
		xhtml: "http://www.w3.org/1999/xhtml",
		xlink: "http://www.w3.org/1999/xlink",
		xml: "http://www.w3.org/XML/1998/namespace",
		xmlns: "http://www.w3.org/2000/xmlns/"
	};
	// node_modules/d3-selection/src/namespace.js
	function namespace_default(name) {
		var prefix = name += "", i = prefix.indexOf(":");
		if (i >= 0 && (prefix = name.slice(0, i)) !== "xmlns") name = name.slice(i + 1);
		return namespaces_default.hasOwnProperty(prefix) ? {
			space: namespaces_default[prefix],
			local: name
		} : name;
	}
	// node_modules/d3-selection/src/creator.js
	function creatorInherit(name) {
		return function() {
			var document = this.ownerDocument, uri = this.namespaceURI;
			return uri === "http://www.w3.org/1999/xhtml" && document.documentElement.namespaceURI === "http://www.w3.org/1999/xhtml" ? document.createElement(name) : document.createElementNS(uri, name);
		};
	}
	function creatorFixed(fullname) {
		return function() {
			return this.ownerDocument.createElementNS(fullname.space, fullname.local);
		};
	}
	function creator_default(name) {
		var fullname = namespace_default(name);
		return (fullname.local ? creatorFixed : creatorInherit)(fullname);
	}
	// node_modules/d3-selection/src/selector.js
	function none() {}
	function selector_default(selector) {
		return selector == null ? none : function() {
			return this.querySelector(selector);
		};
	}
	// node_modules/d3-selection/src/selection/select.js
	function select_default$1(select) {
		if (typeof select !== "function") select = selector_default(select);
		for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) if ((node = group[i]) && (subnode = select.call(node, node.__data__, i, group))) {
			if ("__data__" in node) subnode.__data__ = node.__data__;
			subgroup[i] = subnode;
		}
		return new Selection$1(subgroups, this._parents);
	}
	// node_modules/d3-selection/src/array.js
	function array(x) {
		return x == null ? [] : Array.isArray(x) ? x : Array.from(x);
	}
	// node_modules/d3-selection/src/selectorAll.js
	function empty() {
		return [];
	}
	function selectorAll_default(selector) {
		return selector == null ? empty : function() {
			return this.querySelectorAll(selector);
		};
	}
	// node_modules/d3-selection/src/selection/selectAll.js
	function arrayAll(select) {
		return function() {
			return array(select.apply(this, arguments));
		};
	}
	function selectAll_default(select) {
		if (typeof select === "function") select = arrayAll(select);
		else select = selectorAll_default(select);
		for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
			subgroups.push(select.call(node, node.__data__, i, group));
			parents.push(node);
		}
		return new Selection$1(subgroups, parents);
	}
	// node_modules/d3-selection/src/matcher.js
	function matcher_default(selector) {
		return function() {
			return this.matches(selector);
		};
	}
	function childMatcher(selector) {
		return function(node) {
			return node.matches(selector);
		};
	}
	// node_modules/d3-selection/src/selection/selectChild.js
	var find = Array.prototype.find;
	function childFind(match) {
		return function() {
			return find.call(this.children, match);
		};
	}
	function childFirst() {
		return this.firstElementChild;
	}
	function selectChild_default(match) {
		return this.select(match == null ? childFirst : childFind(typeof match === "function" ? match : childMatcher(match)));
	}
	// node_modules/d3-selection/src/selection/selectChildren.js
	var filter = Array.prototype.filter;
	function children() {
		return Array.from(this.children);
	}
	function childrenFilter(match) {
		return function() {
			return filter.call(this.children, match);
		};
	}
	function selectChildren_default(match) {
		return this.selectAll(match == null ? children : childrenFilter(typeof match === "function" ? match : childMatcher(match)));
	}
	// node_modules/d3-selection/src/selection/filter.js
	function filter_default(match) {
		if (typeof match !== "function") match = matcher_default(match);
		for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) if ((node = group[i]) && match.call(node, node.__data__, i, group)) subgroup.push(node);
		return new Selection$1(subgroups, this._parents);
	}
	// node_modules/d3-selection/src/selection/sparse.js
	function sparse_default(update) {
		return new Array(update.length);
	}
	// node_modules/d3-selection/src/selection/enter.js
	function enter_default() {
		return new Selection$1(this._enter || this._groups.map(sparse_default), this._parents);
	}
	function EnterNode(parent, datum) {
		this.ownerDocument = parent.ownerDocument;
		this.namespaceURI = parent.namespaceURI;
		this._next = null;
		this._parent = parent;
		this.__data__ = datum;
	}
	EnterNode.prototype = {
		constructor: EnterNode,
		appendChild: function(child) {
			return this._parent.insertBefore(child, this._next);
		},
		insertBefore: function(child, next) {
			return this._parent.insertBefore(child, next);
		},
		querySelector: function(selector) {
			return this._parent.querySelector(selector);
		},
		querySelectorAll: function(selector) {
			return this._parent.querySelectorAll(selector);
		}
	};
	// node_modules/d3-selection/src/constant.js
	function constant_default$2(x) {
		return function() {
			return x;
		};
	}
	// node_modules/d3-selection/src/selection/data.js
	function bindIndex(parent, group, enter, update, exit, data) {
		var i = 0, node, groupLength = group.length, dataLength = data.length;
		for (; i < dataLength; ++i) if (node = group[i]) {
			node.__data__ = data[i];
			update[i] = node;
		} else enter[i] = new EnterNode(parent, data[i]);
		for (; i < groupLength; ++i) if (node = group[i]) exit[i] = node;
	}
	function bindKey(parent, group, enter, update, exit, data, key) {
		var i, node, nodeByKeyValue = /* @__PURE__ */ new Map(), groupLength = group.length, dataLength = data.length, keyValues = new Array(groupLength), keyValue;
		for (i = 0; i < groupLength; ++i) if (node = group[i]) {
			keyValues[i] = keyValue = key.call(node, node.__data__, i, group) + "";
			if (nodeByKeyValue.has(keyValue)) exit[i] = node;
			else nodeByKeyValue.set(keyValue, node);
		}
		for (i = 0; i < dataLength; ++i) {
			keyValue = key.call(parent, data[i], i, data) + "";
			if (node = nodeByKeyValue.get(keyValue)) {
				update[i] = node;
				node.__data__ = data[i];
				nodeByKeyValue.delete(keyValue);
			} else enter[i] = new EnterNode(parent, data[i]);
		}
		for (i = 0; i < groupLength; ++i) if ((node = group[i]) && nodeByKeyValue.get(keyValues[i]) === node) exit[i] = node;
	}
	function datum(node) {
		return node.__data__;
	}
	function data_default(value, key) {
		if (!arguments.length) return Array.from(this, datum);
		var bind = key ? bindKey : bindIndex, parents = this._parents, groups = this._groups;
		if (typeof value !== "function") value = constant_default$2(value);
		for (var m = groups.length, update = new Array(m), enter = new Array(m), exit = new Array(m), j = 0; j < m; ++j) {
			var parent = parents[j], group = groups[j], groupLength = group.length, data = arraylike(value.call(parent, parent && parent.__data__, j, parents)), dataLength = data.length, enterGroup = enter[j] = new Array(dataLength), updateGroup = update[j] = new Array(dataLength);
			bind(parent, group, enterGroup, updateGroup, exit[j] = new Array(groupLength), data, key);
			for (var i0 = 0, i1 = 0, previous, next; i0 < dataLength; ++i0) if (previous = enterGroup[i0]) {
				if (i0 >= i1) i1 = i0 + 1;
				while (!(next = updateGroup[i1]) && ++i1 < dataLength);
				previous._next = next || null;
			}
		}
		update = new Selection$1(update, parents);
		update._enter = enter;
		update._exit = exit;
		return update;
	}
	function arraylike(data) {
		return typeof data === "object" && "length" in data ? data : Array.from(data);
	}
	// node_modules/d3-selection/src/selection/exit.js
	function exit_default() {
		return new Selection$1(this._exit || this._groups.map(sparse_default), this._parents);
	}
	// node_modules/d3-selection/src/selection/join.js
	function join_default(onenter, onupdate, onexit) {
		var enter = this.enter(), update = this, exit = this.exit();
		if (typeof onenter === "function") {
			enter = onenter(enter);
			if (enter) enter = enter.selection();
		} else enter = enter.append(onenter + "");
		if (onupdate != null) {
			update = onupdate(update);
			if (update) update = update.selection();
		}
		if (onexit == null) exit.remove();
		else onexit(exit);
		return enter && update ? enter.merge(update).order() : update;
	}
	// node_modules/d3-selection/src/selection/merge.js
	function merge_default(context) {
		var selection = context.selection ? context.selection() : context;
		for (var groups0 = this._groups, groups1 = selection._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge = merges[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group0[i] || group1[i]) merge[i] = node;
		for (; j < m0; ++j) merges[j] = groups0[j];
		return new Selection$1(merges, this._parents);
	}
	// node_modules/d3-selection/src/selection/order.js
	function order_default() {
		for (var groups = this._groups, j = -1, m = groups.length; ++j < m;) for (var group = groups[j], i = group.length - 1, next = group[i], node; --i >= 0;) if (node = group[i]) {
			if (next && node.compareDocumentPosition(next) ^ 4) next.parentNode.insertBefore(node, next);
			next = node;
		}
		return this;
	}
	// node_modules/d3-selection/src/selection/sort.js
	function sort_default(compare) {
		if (!compare) compare = ascending$1;
		function compareNode(a, b) {
			return a && b ? compare(a.__data__, b.__data__) : !a - !b;
		}
		for (var groups = this._groups, m = groups.length, sortgroups = new Array(m), j = 0; j < m; ++j) {
			for (var group = groups[j], n = group.length, sortgroup = sortgroups[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group[i]) sortgroup[i] = node;
			sortgroup.sort(compareNode);
		}
		return new Selection$1(sortgroups, this._parents).order();
	}
	function ascending$1(a, b) {
		return a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
	}
	// node_modules/d3-selection/src/selection/call.js
	function call_default() {
		var callback = arguments[0];
		arguments[0] = this;
		callback.apply(null, arguments);
		return this;
	}
	// node_modules/d3-selection/src/selection/nodes.js
	function nodes_default() {
		return Array.from(this);
	}
	// node_modules/d3-selection/src/selection/node.js
	function node_default() {
		for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length; i < n; ++i) {
			var node = group[i];
			if (node) return node;
		}
		return null;
	}
	// node_modules/d3-selection/src/selection/size.js
	function size_default() {
		let size = 0;
		for (const node of this) ++size;
		return size;
	}
	// node_modules/d3-selection/src/selection/empty.js
	function empty_default() {
		return !this.node();
	}
	// node_modules/d3-selection/src/selection/each.js
	function each_default(callback) {
		for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) if (node = group[i]) callback.call(node, node.__data__, i, group);
		return this;
	}
	// node_modules/d3-selection/src/selection/attr.js
	function attrRemove$1(name) {
		return function() {
			this.removeAttribute(name);
		};
	}
	function attrRemoveNS$1(fullname) {
		return function() {
			this.removeAttributeNS(fullname.space, fullname.local);
		};
	}
	function attrConstant$1(name, value) {
		return function() {
			this.setAttribute(name, value);
		};
	}
	function attrConstantNS$1(fullname, value) {
		return function() {
			this.setAttributeNS(fullname.space, fullname.local, value);
		};
	}
	function attrFunction$1(name, value) {
		return function() {
			var v = value.apply(this, arguments);
			if (v == null) this.removeAttribute(name);
			else this.setAttribute(name, v);
		};
	}
	function attrFunctionNS$1(fullname, value) {
		return function() {
			var v = value.apply(this, arguments);
			if (v == null) this.removeAttributeNS(fullname.space, fullname.local);
			else this.setAttributeNS(fullname.space, fullname.local, v);
		};
	}
	function attr_default(name, value) {
		var fullname = namespace_default(name);
		if (arguments.length < 2) {
			var node = this.node();
			return fullname.local ? node.getAttributeNS(fullname.space, fullname.local) : node.getAttribute(fullname);
		}
		return this.each((value == null ? fullname.local ? attrRemoveNS$1 : attrRemove$1 : typeof value === "function" ? fullname.local ? attrFunctionNS$1 : attrFunction$1 : fullname.local ? attrConstantNS$1 : attrConstant$1)(fullname, value));
	}
	// node_modules/d3-selection/src/window.js
	function window_default(node) {
		return node.ownerDocument && node.ownerDocument.defaultView || node.document && node || node.defaultView;
	}
	// node_modules/d3-selection/src/selection/style.js
	function styleRemove$1(name) {
		return function() {
			this.style.removeProperty(name);
		};
	}
	function styleConstant$1(name, value, priority) {
		return function() {
			this.style.setProperty(name, value, priority);
		};
	}
	function styleFunction$1(name, value, priority) {
		return function() {
			var v = value.apply(this, arguments);
			if (v == null) this.style.removeProperty(name);
			else this.style.setProperty(name, v, priority);
		};
	}
	function style_default(name, value, priority) {
		return arguments.length > 1 ? this.each((value == null ? styleRemove$1 : typeof value === "function" ? styleFunction$1 : styleConstant$1)(name, value, priority == null ? "" : priority)) : styleValue(this.node(), name);
	}
	function styleValue(node, name) {
		return node.style.getPropertyValue(name) || window_default(node).getComputedStyle(node, null).getPropertyValue(name);
	}
	// node_modules/d3-selection/src/selection/property.js
	function propertyRemove(name) {
		return function() {
			delete this[name];
		};
	}
	function propertyConstant(name, value) {
		return function() {
			this[name] = value;
		};
	}
	function propertyFunction(name, value) {
		return function() {
			var v = value.apply(this, arguments);
			if (v == null) delete this[name];
			else this[name] = v;
		};
	}
	function property_default(name, value) {
		return arguments.length > 1 ? this.each((value == null ? propertyRemove : typeof value === "function" ? propertyFunction : propertyConstant)(name, value)) : this.node()[name];
	}
	// node_modules/d3-selection/src/selection/classed.js
	function classArray(string) {
		return string.trim().split(/^|\s+/);
	}
	function classList(node) {
		return node.classList || new ClassList(node);
	}
	function ClassList(node) {
		this._node = node;
		this._names = classArray(node.getAttribute("class") || "");
	}
	ClassList.prototype = {
		add: function(name) {
			if (this._names.indexOf(name) < 0) {
				this._names.push(name);
				this._node.setAttribute("class", this._names.join(" "));
			}
		},
		remove: function(name) {
			var i = this._names.indexOf(name);
			if (i >= 0) {
				this._names.splice(i, 1);
				this._node.setAttribute("class", this._names.join(" "));
			}
		},
		contains: function(name) {
			return this._names.indexOf(name) >= 0;
		}
	};
	function classedAdd(node, names) {
		var list = classList(node), i = -1, n = names.length;
		while (++i < n) list.add(names[i]);
	}
	function classedRemove(node, names) {
		var list = classList(node), i = -1, n = names.length;
		while (++i < n) list.remove(names[i]);
	}
	function classedTrue(names) {
		return function() {
			classedAdd(this, names);
		};
	}
	function classedFalse(names) {
		return function() {
			classedRemove(this, names);
		};
	}
	function classedFunction(names, value) {
		return function() {
			(value.apply(this, arguments) ? classedAdd : classedRemove)(this, names);
		};
	}
	function classed_default(name, value) {
		var names = classArray(name + "");
		if (arguments.length < 2) {
			var list = classList(this.node()), i = -1, n = names.length;
			while (++i < n) if (!list.contains(names[i])) return false;
			return true;
		}
		return this.each((typeof value === "function" ? classedFunction : value ? classedTrue : classedFalse)(names, value));
	}
	// node_modules/d3-selection/src/selection/text.js
	function textRemove() {
		this.textContent = "";
	}
	function textConstant$1(value) {
		return function() {
			this.textContent = value;
		};
	}
	function textFunction$1(value) {
		return function() {
			var v = value.apply(this, arguments);
			this.textContent = v == null ? "" : v;
		};
	}
	function text_default(value) {
		return arguments.length ? this.each(value == null ? textRemove : (typeof value === "function" ? textFunction$1 : textConstant$1)(value)) : this.node().textContent;
	}
	// node_modules/d3-selection/src/selection/html.js
	function htmlRemove() {
		this.innerHTML = "";
	}
	function htmlConstant(value) {
		return function() {
			this.innerHTML = value;
		};
	}
	function htmlFunction(value) {
		return function() {
			var v = value.apply(this, arguments);
			this.innerHTML = v == null ? "" : v;
		};
	}
	function html_default(value) {
		return arguments.length ? this.each(value == null ? htmlRemove : (typeof value === "function" ? htmlFunction : htmlConstant)(value)) : this.node().innerHTML;
	}
	// node_modules/d3-selection/src/selection/raise.js
	function raise() {
		if (this.nextSibling) this.parentNode.appendChild(this);
	}
	function raise_default() {
		return this.each(raise);
	}
	// node_modules/d3-selection/src/selection/lower.js
	function lower() {
		if (this.previousSibling) this.parentNode.insertBefore(this, this.parentNode.firstChild);
	}
	function lower_default() {
		return this.each(lower);
	}
	// node_modules/d3-selection/src/selection/append.js
	function append_default(name) {
		var create = typeof name === "function" ? name : creator_default(name);
		return this.select(function() {
			return this.appendChild(create.apply(this, arguments));
		});
	}
	// node_modules/d3-selection/src/selection/insert.js
	function constantNull() {
		return null;
	}
	function insert_default(name, before) {
		var create = typeof name === "function" ? name : creator_default(name), select = before == null ? constantNull : typeof before === "function" ? before : selector_default(before);
		return this.select(function() {
			return this.insertBefore(create.apply(this, arguments), select.apply(this, arguments) || null);
		});
	}
	// node_modules/d3-selection/src/selection/remove.js
	function remove() {
		var parent = this.parentNode;
		if (parent) parent.removeChild(this);
	}
	function remove_default() {
		return this.each(remove);
	}
	// node_modules/d3-selection/src/selection/clone.js
	function selection_cloneShallow() {
		var clone = this.cloneNode(false), parent = this.parentNode;
		return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
	}
	function selection_cloneDeep() {
		var clone = this.cloneNode(true), parent = this.parentNode;
		return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
	}
	function clone_default(deep) {
		return this.select(deep ? selection_cloneDeep : selection_cloneShallow);
	}
	// node_modules/d3-selection/src/selection/datum.js
	function datum_default(value) {
		return arguments.length ? this.property("__data__", value) : this.node().__data__;
	}
	// node_modules/d3-selection/src/selection/on.js
	function contextListener(listener) {
		return function(event) {
			listener.call(this, event, this.__data__);
		};
	}
	function parseTypenames$1(typenames) {
		return typenames.trim().split(/^|\s+/).map(function(t) {
			var name = "", i = t.indexOf(".");
			if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
			return {
				type: t,
				name
			};
		});
	}
	function onRemove(typename) {
		return function() {
			var on = this.__on;
			if (!on) return;
			for (var j = 0, i = -1, m = on.length, o; j < m; ++j) if (o = on[j], (!typename.type || o.type === typename.type) && o.name === typename.name) this.removeEventListener(o.type, o.listener, o.options);
			else on[++i] = o;
			if (++i) on.length = i;
			else delete this.__on;
		};
	}
	function onAdd(typename, value, options) {
		return function() {
			var on = this.__on, o, listener = contextListener(value);
			if (on) {
				for (var j = 0, m = on.length; j < m; ++j) if ((o = on[j]).type === typename.type && o.name === typename.name) {
					this.removeEventListener(o.type, o.listener, o.options);
					this.addEventListener(o.type, o.listener = listener, o.options = options);
					o.value = value;
					return;
				}
			}
			this.addEventListener(typename.type, listener, options);
			o = {
				type: typename.type,
				name: typename.name,
				value,
				listener,
				options
			};
			if (!on) this.__on = [o];
			else on.push(o);
		};
	}
	function on_default(typename, value, options) {
		var typenames = parseTypenames$1(typename + ""), i, n = typenames.length, t;
		if (arguments.length < 2) {
			var on = this.node().__on;
			if (on) {
				for (var j = 0, m = on.length, o; j < m; ++j) for (i = 0, o = on[j]; i < n; ++i) if ((t = typenames[i]).type === o.type && t.name === o.name) return o.value;
			}
			return;
		}
		on = value ? onAdd : onRemove;
		for (i = 0; i < n; ++i) this.each(on(typenames[i], value, options));
		return this;
	}
	// node_modules/d3-selection/src/selection/dispatch.js
	function dispatchEvent(node, type, params) {
		var window = window_default(node), event = window.CustomEvent;
		if (typeof event === "function") event = new event(type, params);
		else {
			event = window.document.createEvent("Event");
			if (params) event.initEvent(type, params.bubbles, params.cancelable), event.detail = params.detail;
			else event.initEvent(type, false, false);
		}
		node.dispatchEvent(event);
	}
	function dispatchConstant(type, params) {
		return function() {
			return dispatchEvent(this, type, params);
		};
	}
	function dispatchFunction(type, params) {
		return function() {
			return dispatchEvent(this, type, params.apply(this, arguments));
		};
	}
	function dispatch_default(type, params) {
		return this.each((typeof params === "function" ? dispatchFunction : dispatchConstant)(type, params));
	}
	// node_modules/d3-selection/src/selection/iterator.js
	function* iterator_default() {
		for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) if (node = group[i]) yield node;
	}
	// node_modules/d3-selection/src/selection/index.js
	var root = [null];
	function Selection$1(groups, parents) {
		this._groups = groups;
		this._parents = parents;
	}
	function selection() {
		return new Selection$1([[document.documentElement]], root);
	}
	function selection_selection() {
		return this;
	}
	Selection$1.prototype = selection.prototype = {
		constructor: Selection$1,
		select: select_default$1,
		selectAll: selectAll_default,
		selectChild: selectChild_default,
		selectChildren: selectChildren_default,
		filter: filter_default,
		data: data_default,
		enter: enter_default,
		exit: exit_default,
		join: join_default,
		merge: merge_default,
		selection: selection_selection,
		order: order_default,
		sort: sort_default,
		call: call_default,
		nodes: nodes_default,
		node: node_default,
		size: size_default,
		empty: empty_default,
		each: each_default,
		attr: attr_default,
		style: style_default,
		property: property_default,
		classed: classed_default,
		text: text_default,
		html: html_default,
		raise: raise_default,
		lower: lower_default,
		append: append_default,
		insert: insert_default,
		remove: remove_default,
		clone: clone_default,
		datum: datum_default,
		on: on_default,
		dispatch: dispatch_default,
		[Symbol.iterator]: iterator_default
	};
	// node_modules/d3-selection/src/select.js
	function select_default(selector) {
		return typeof selector === "string" ? new Selection$1([[document.querySelector(selector)]], [document.documentElement]) : new Selection$1([[selector]], root);
	}
	// node_modules/d3-selection/src/sourceEvent.js
	function sourceEvent_default(event) {
		let sourceEvent;
		while (sourceEvent = event.sourceEvent) event = sourceEvent;
		return event;
	}
	// node_modules/d3-selection/src/pointer.js
	function pointer_default(event, node) {
		event = sourceEvent_default(event);
		if (node === void 0) node = event.currentTarget;
		if (node) {
			var svg = node.ownerSVGElement || node;
			if (svg.createSVGPoint) {
				var point = svg.createSVGPoint();
				point.x = event.clientX, point.y = event.clientY;
				point = point.matrixTransform(node.getScreenCTM().inverse());
				return [point.x, point.y];
			}
			if (node.getBoundingClientRect) {
				var rect = node.getBoundingClientRect();
				return [event.clientX - rect.left - node.clientLeft, event.clientY - rect.top - node.clientTop];
			}
		}
		return [event.pageX, event.pageY];
	}
	// node_modules/d3-dispatch/dist/d3-dispatch.mjs
	var noop = { value: () => {} };
	function dispatch() {
		for (var i = 0, n = arguments.length, _ = {}, t; i < n; ++i) {
			if (!(t = arguments[i] + "") || t in _ || /[\s.]/.test(t)) throw new Error("illegal type: " + t);
			_[t] = [];
		}
		return new Dispatch(_);
	}
	function Dispatch(_) {
		this._ = _;
	}
	function parseTypenames(typenames, types) {
		return typenames.trim().split(/^|\s+/).map(function(t) {
			var name = "", i = t.indexOf(".");
			if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
			if (t && !types.hasOwnProperty(t)) throw new Error("unknown type: " + t);
			return {
				type: t,
				name
			};
		});
	}
	Dispatch.prototype = dispatch.prototype = {
		constructor: Dispatch,
		on: function(typename, callback) {
			var _ = this._, T = parseTypenames(typename + "", _), t, i = -1, n = T.length;
			if (arguments.length < 2) {
				while (++i < n) if ((t = (typename = T[i]).type) && (t = get$1(_[t], typename.name))) return t;
				return;
			}
			if (callback != null && typeof callback !== "function") throw new Error("invalid callback: " + callback);
			while (++i < n) if (t = (typename = T[i]).type) _[t] = set$1(_[t], typename.name, callback);
			else if (callback == null) for (t in _) _[t] = set$1(_[t], typename.name, null);
			return this;
		},
		copy: function() {
			var copy = {}, _ = this._;
			for (var t in _) copy[t] = _[t].slice();
			return new Dispatch(copy);
		},
		call: function(type, that) {
			if ((n = arguments.length - 2) > 0) for (var args = new Array(n), i = 0, n, t; i < n; ++i) args[i] = arguments[i + 2];
			if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
			for (t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
		},
		apply: function(type, that, args) {
			if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
			for (var t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
		}
	};
	function get$1(type, name) {
		for (var i = 0, n = type.length, c; i < n; ++i) if ((c = type[i]).name === name) return c.value;
	}
	function set$1(type, name, callback) {
		for (var i = 0, n = type.length; i < n; ++i) if (type[i].name === name) {
			type[i] = noop, type = type.slice(0, i).concat(type.slice(i + 1));
			break;
		}
		if (callback != null) type.push({
			name,
			value: callback
		});
		return type;
	}
	// node_modules/d3-drag/dist/d3-drag.mjs
	var nonpassivecapture = {
		capture: true,
		passive: false
	};
	function noevent(event) {
		event.preventDefault();
		event.stopImmediatePropagation();
	}
	function nodrag(view) {
		var root = view.document.documentElement, selection = select_default(view).on("dragstart.drag", noevent, nonpassivecapture);
		if ("onselectstart" in root) selection.on("selectstart.drag", noevent, nonpassivecapture);
		else {
			root.__noselect = root.style.MozUserSelect;
			root.style.MozUserSelect = "none";
		}
	}
	function yesdrag(view, noclick) {
		var root = view.document.documentElement, selection = select_default(view).on("dragstart.drag", null);
		if (noclick) {
			selection.on("click.drag", noevent, nonpassivecapture);
			setTimeout(function() {
				selection.on("click.drag", null);
			}, 0);
		}
		if ("onselectstart" in root) selection.on("selectstart.drag", null);
		else {
			root.style.MozUserSelect = root.__noselect;
			delete root.__noselect;
		}
	}
	function DragEvent(type, { sourceEvent, subject, target, identifier, active, x, y, dx, dy, dispatch }) {
		Object.defineProperties(this, {
			type: {
				value: type,
				enumerable: true,
				configurable: true
			},
			sourceEvent: {
				value: sourceEvent,
				enumerable: true,
				configurable: true
			},
			subject: {
				value: subject,
				enumerable: true,
				configurable: true
			},
			target: {
				value: target,
				enumerable: true,
				configurable: true
			},
			identifier: {
				value: identifier,
				enumerable: true,
				configurable: true
			},
			active: {
				value: active,
				enumerable: true,
				configurable: true
			},
			x: {
				value: x,
				enumerable: true,
				configurable: true
			},
			y: {
				value: y,
				enumerable: true,
				configurable: true
			},
			dx: {
				value: dx,
				enumerable: true,
				configurable: true
			},
			dy: {
				value: dy,
				enumerable: true,
				configurable: true
			},
			_: { value: dispatch }
		});
	}
	DragEvent.prototype.on = function() {
		var value = this._.on.apply(this._, arguments);
		return value === this._ ? this : value;
	};
	// node_modules/d3-color/dist/d3-color.mjs
	function define(constructor, factory, prototype) {
		constructor.prototype = factory.prototype = prototype;
		prototype.constructor = constructor;
	}
	function extend(parent, definition) {
		var prototype = Object.create(parent.prototype);
		for (var key in definition) prototype[key] = definition[key];
		return prototype;
	}
	function Color() {}
	var darker = .7;
	var brighter = 1 / darker;
	var reI = "\\s*([+-]?\\d+)\\s*";
	var reN = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*";
	var reP = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*";
	var reHex = /^#([0-9a-f]{3,8})$/;
	var reRgbInteger = new RegExp(`^rgb\\(${reI},${reI},${reI}\\)$`);
	var reRgbPercent = new RegExp(`^rgb\\(${reP},${reP},${reP}\\)$`);
	var reRgbaInteger = new RegExp(`^rgba\\(${reI},${reI},${reI},${reN}\\)$`);
	var reRgbaPercent = new RegExp(`^rgba\\(${reP},${reP},${reP},${reN}\\)$`);
	var reHslPercent = new RegExp(`^hsl\\(${reN},${reP},${reP}\\)$`);
	var reHslaPercent = new RegExp(`^hsla\\(${reN},${reP},${reP},${reN}\\)$`);
	var named = {
		aliceblue: 0xf0f8ff,
		antiquewhite: 0xfaebd7,
		aqua: 65535,
		aquamarine: 8388564,
		azure: 0xf0ffff,
		beige: 0xf5f5dc,
		bisque: 0xffe4c4,
		black: 0,
		blanchedalmond: 0xffebcd,
		blue: 255,
		blueviolet: 9055202,
		brown: 0xa52a2a,
		burlywood: 0xdeb887,
		cadetblue: 6266528,
		chartreuse: 8388352,
		chocolate: 0xd2691e,
		coral: 0xff7f50,
		cornflowerblue: 6591981,
		cornsilk: 0xfff8dc,
		crimson: 0xdc143c,
		cyan: 65535,
		darkblue: 139,
		darkcyan: 35723,
		darkgoldenrod: 0xb8860b,
		darkgray: 0xa9a9a9,
		darkgreen: 25600,
		darkgrey: 0xa9a9a9,
		darkkhaki: 0xbdb76b,
		darkmagenta: 9109643,
		darkolivegreen: 5597999,
		darkorange: 0xff8c00,
		darkorchid: 0x9932cc,
		darkred: 9109504,
		darksalmon: 0xe9967a,
		darkseagreen: 9419919,
		darkslateblue: 4734347,
		darkslategray: 3100495,
		darkslategrey: 3100495,
		darkturquoise: 52945,
		darkviolet: 9699539,
		deeppink: 0xff1493,
		deepskyblue: 49151,
		dimgray: 6908265,
		dimgrey: 6908265,
		dodgerblue: 2003199,
		firebrick: 0xb22222,
		floralwhite: 0xfffaf0,
		forestgreen: 2263842,
		fuchsia: 0xff00ff,
		gainsboro: 0xdcdcdc,
		ghostwhite: 0xf8f8ff,
		gold: 0xffd700,
		goldenrod: 0xdaa520,
		gray: 8421504,
		green: 32768,
		greenyellow: 0xadff2f,
		grey: 8421504,
		honeydew: 0xf0fff0,
		hotpink: 0xff69b4,
		indianred: 0xcd5c5c,
		indigo: 4915330,
		ivory: 0xfffff0,
		khaki: 0xf0e68c,
		lavender: 0xe6e6fa,
		lavenderblush: 0xfff0f5,
		lawngreen: 8190976,
		lemonchiffon: 0xfffacd,
		lightblue: 0xadd8e6,
		lightcoral: 0xf08080,
		lightcyan: 0xe0ffff,
		lightgoldenrodyellow: 0xfafad2,
		lightgray: 0xd3d3d3,
		lightgreen: 9498256,
		lightgrey: 0xd3d3d3,
		lightpink: 0xffb6c1,
		lightsalmon: 0xffa07a,
		lightseagreen: 2142890,
		lightskyblue: 8900346,
		lightslategray: 7833753,
		lightslategrey: 7833753,
		lightsteelblue: 0xb0c4de,
		lightyellow: 0xffffe0,
		lime: 65280,
		limegreen: 3329330,
		linen: 0xfaf0e6,
		magenta: 0xff00ff,
		maroon: 8388608,
		mediumaquamarine: 6737322,
		mediumblue: 205,
		mediumorchid: 0xba55d3,
		mediumpurple: 9662683,
		mediumseagreen: 3978097,
		mediumslateblue: 8087790,
		mediumspringgreen: 64154,
		mediumturquoise: 4772300,
		mediumvioletred: 0xc71585,
		midnightblue: 1644912,
		mintcream: 0xf5fffa,
		mistyrose: 0xffe4e1,
		moccasin: 0xffe4b5,
		navajowhite: 0xffdead,
		navy: 128,
		oldlace: 0xfdf5e6,
		olive: 8421376,
		olivedrab: 7048739,
		orange: 0xffa500,
		orangered: 0xff4500,
		orchid: 0xda70d6,
		palegoldenrod: 0xeee8aa,
		palegreen: 0x98fb98,
		paleturquoise: 0xafeeee,
		palevioletred: 0xdb7093,
		papayawhip: 0xffefd5,
		peachpuff: 0xffdab9,
		peru: 0xcd853f,
		pink: 0xffc0cb,
		plum: 0xdda0dd,
		powderblue: 0xb0e0e6,
		purple: 8388736,
		rebeccapurple: 6697881,
		red: 0xff0000,
		rosybrown: 0xbc8f8f,
		royalblue: 4286945,
		saddlebrown: 9127187,
		salmon: 0xfa8072,
		sandybrown: 0xf4a460,
		seagreen: 3050327,
		seashell: 0xfff5ee,
		sienna: 0xa0522d,
		silver: 0xc0c0c0,
		skyblue: 8900331,
		slateblue: 6970061,
		slategray: 7372944,
		slategrey: 7372944,
		snow: 0xfffafa,
		springgreen: 65407,
		steelblue: 4620980,
		tan: 0xd2b48c,
		teal: 32896,
		thistle: 0xd8bfd8,
		tomato: 0xff6347,
		turquoise: 4251856,
		violet: 0xee82ee,
		wheat: 0xf5deb3,
		white: 0xffffff,
		whitesmoke: 0xf5f5f5,
		yellow: 0xffff00,
		yellowgreen: 0x9acd32
	};
	define(Color, color, {
		copy(channels) {
			return Object.assign(new this.constructor(), this, channels);
		},
		displayable() {
			return this.rgb().displayable();
		},
		hex: color_formatHex,
		formatHex: color_formatHex,
		formatHex8: color_formatHex8,
		formatHsl: color_formatHsl,
		formatRgb: color_formatRgb,
		toString: color_formatRgb
	});
	function color_formatHex() {
		return this.rgb().formatHex();
	}
	function color_formatHex8() {
		return this.rgb().formatHex8();
	}
	function color_formatHsl() {
		return hslConvert(this).formatHsl();
	}
	function color_formatRgb() {
		return this.rgb().formatRgb();
	}
	function color(format) {
		var m, l;
		format = (format + "").trim().toLowerCase();
		return (m = reHex.exec(format)) ? (l = m[1].length, m = parseInt(m[1], 16), l === 6 ? rgbn(m) : l === 3 ? new Rgb(m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, (m & 15) << 4 | m & 15, 1) : l === 8 ? rgba(m >> 24 & 255, m >> 16 & 255, m >> 8 & 255, (m & 255) / 255) : l === 4 ? rgba(m >> 12 & 15 | m >> 8 & 240, m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, ((m & 15) << 4 | m & 15) / 255) : null) : (m = reRgbInteger.exec(format)) ? new Rgb(m[1], m[2], m[3], 1) : (m = reRgbPercent.exec(format)) ? new Rgb(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, 1) : (m = reRgbaInteger.exec(format)) ? rgba(m[1], m[2], m[3], m[4]) : (m = reRgbaPercent.exec(format)) ? rgba(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, m[4]) : (m = reHslPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, 1) : (m = reHslaPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, m[4]) : named.hasOwnProperty(format) ? rgbn(named[format]) : format === "transparent" ? new Rgb(NaN, NaN, NaN, 0) : null;
	}
	function rgbn(n) {
		return new Rgb(n >> 16 & 255, n >> 8 & 255, n & 255, 1);
	}
	function rgba(r, g, b, a) {
		if (a <= 0) r = g = b = NaN;
		return new Rgb(r, g, b, a);
	}
	function rgbConvert(o) {
		if (!(o instanceof Color)) o = color(o);
		if (!o) return new Rgb();
		o = o.rgb();
		return new Rgb(o.r, o.g, o.b, o.opacity);
	}
	function rgb$1(r, g, b, opacity) {
		return arguments.length === 1 ? rgbConvert(r) : new Rgb(r, g, b, opacity == null ? 1 : opacity);
	}
	function Rgb(r, g, b, opacity) {
		this.r = +r;
		this.g = +g;
		this.b = +b;
		this.opacity = +opacity;
	}
	define(Rgb, rgb$1, extend(Color, {
		brighter(k) {
			k = k == null ? brighter : Math.pow(brighter, k);
			return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
		},
		darker(k) {
			k = k == null ? darker : Math.pow(darker, k);
			return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
		},
		rgb() {
			return this;
		},
		clamp() {
			return new Rgb(clampi(this.r), clampi(this.g), clampi(this.b), clampa(this.opacity));
		},
		displayable() {
			return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1;
		},
		hex: rgb_formatHex,
		formatHex: rgb_formatHex,
		formatHex8: rgb_formatHex8,
		formatRgb: rgb_formatRgb,
		toString: rgb_formatRgb
	}));
	function rgb_formatHex() {
		return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}`;
	}
	function rgb_formatHex8() {
		return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}${hex((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
	}
	function rgb_formatRgb() {
		const a = clampa(this.opacity);
		return `${a === 1 ? "rgb(" : "rgba("}${clampi(this.r)}, ${clampi(this.g)}, ${clampi(this.b)}${a === 1 ? ")" : `, ${a})`}`;
	}
	function clampa(opacity) {
		return isNaN(opacity) ? 1 : Math.max(0, Math.min(1, opacity));
	}
	function clampi(value) {
		return Math.max(0, Math.min(255, Math.round(value) || 0));
	}
	function hex(value) {
		value = clampi(value);
		return (value < 16 ? "0" : "") + value.toString(16);
	}
	function hsla(h, s, l, a) {
		if (a <= 0) h = s = l = NaN;
		else if (l <= 0 || l >= 1) h = s = NaN;
		else if (s <= 0) h = NaN;
		return new Hsl(h, s, l, a);
	}
	function hslConvert(o) {
		if (o instanceof Hsl) return new Hsl(o.h, o.s, o.l, o.opacity);
		if (!(o instanceof Color)) o = color(o);
		if (!o) return new Hsl();
		if (o instanceof Hsl) return o;
		o = o.rgb();
		var r = o.r / 255, g = o.g / 255, b = o.b / 255, min = Math.min(r, g, b), max = Math.max(r, g, b), h = NaN, s = max - min, l = (max + min) / 2;
		if (s) {
			if (r === max) h = (g - b) / s + (g < b) * 6;
			else if (g === max) h = (b - r) / s + 2;
			else h = (r - g) / s + 4;
			s /= l < .5 ? max + min : 2 - max - min;
			h *= 60;
		} else s = l > 0 && l < 1 ? 0 : h;
		return new Hsl(h, s, l, o.opacity);
	}
	function hsl$1(h, s, l, opacity) {
		return arguments.length === 1 ? hslConvert(h) : new Hsl(h, s, l, opacity == null ? 1 : opacity);
	}
	function Hsl(h, s, l, opacity) {
		this.h = +h;
		this.s = +s;
		this.l = +l;
		this.opacity = +opacity;
	}
	define(Hsl, hsl$1, extend(Color, {
		brighter(k) {
			k = k == null ? brighter : Math.pow(brighter, k);
			return new Hsl(this.h, this.s, this.l * k, this.opacity);
		},
		darker(k) {
			k = k == null ? darker : Math.pow(darker, k);
			return new Hsl(this.h, this.s, this.l * k, this.opacity);
		},
		rgb() {
			var h = this.h % 360 + (this.h < 0) * 360, s = isNaN(h) || isNaN(this.s) ? 0 : this.s, l = this.l, m2 = l + (l < .5 ? l : 1 - l) * s, m1 = 2 * l - m2;
			return new Rgb(hsl2rgb(h >= 240 ? h - 240 : h + 120, m1, m2), hsl2rgb(h, m1, m2), hsl2rgb(h < 120 ? h + 240 : h - 120, m1, m2), this.opacity);
		},
		clamp() {
			return new Hsl(clamph(this.h), clampt(this.s), clampt(this.l), clampa(this.opacity));
		},
		displayable() {
			return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1;
		},
		formatHsl() {
			const a = clampa(this.opacity);
			return `${a === 1 ? "hsl(" : "hsla("}${clamph(this.h)}, ${clampt(this.s) * 100}%, ${clampt(this.l) * 100}%${a === 1 ? ")" : `, ${a})`}`;
		}
	}));
	function clamph(value) {
		value = (value || 0) % 360;
		return value < 0 ? value + 360 : value;
	}
	function clampt(value) {
		return Math.max(0, Math.min(1, value || 0));
	}
	function hsl2rgb(h, m1, m2) {
		return (h < 60 ? m1 + (m2 - m1) * h / 60 : h < 180 ? m2 : h < 240 ? m1 + (m2 - m1) * (240 - h) / 60 : m1) * 255;
	}
	var radians = Math.PI / 180;
	var degrees$1 = 180 / Math.PI;
	var K = 18;
	var Xn = .96422;
	var Yn = 1;
	var Zn = .82521;
	var t0 = 4 / 29;
	var t1 = 6 / 29;
	var t2 = 3 * t1 * t1;
	var t3 = t1 * t1 * t1;
	function labConvert(o) {
		if (o instanceof Lab) return new Lab(o.l, o.a, o.b, o.opacity);
		if (o instanceof Hcl) return hcl2lab(o);
		if (!(o instanceof Rgb)) o = rgbConvert(o);
		var r = rgb2lrgb(o.r), g = rgb2lrgb(o.g), b = rgb2lrgb(o.b), y = xyz2lab((.2225045 * r + .7168786 * g + .0606169 * b) / Yn), x, z;
		if (r === g && g === b) x = z = y;
		else {
			x = xyz2lab((.4360747 * r + .3850649 * g + .1430804 * b) / Xn);
			z = xyz2lab((.0139322 * r + .0971045 * g + .7141733 * b) / Zn);
		}
		return new Lab(116 * y - 16, 500 * (x - y), 200 * (y - z), o.opacity);
	}
	function lab(l, a, b, opacity) {
		return arguments.length === 1 ? labConvert(l) : new Lab(l, a, b, opacity == null ? 1 : opacity);
	}
	function Lab(l, a, b, opacity) {
		this.l = +l;
		this.a = +a;
		this.b = +b;
		this.opacity = +opacity;
	}
	define(Lab, lab, extend(Color, {
		brighter(k) {
			return new Lab(this.l + K * (k == null ? 1 : k), this.a, this.b, this.opacity);
		},
		darker(k) {
			return new Lab(this.l - K * (k == null ? 1 : k), this.a, this.b, this.opacity);
		},
		rgb() {
			var y = (this.l + 16) / 116, x = isNaN(this.a) ? y : y + this.a / 500, z = isNaN(this.b) ? y : y - this.b / 200;
			x = Xn * lab2xyz(x);
			y = Yn * lab2xyz(y);
			z = Zn * lab2xyz(z);
			return new Rgb(lrgb2rgb(3.1338561 * x - 1.6168667 * y - .4906146 * z), lrgb2rgb(-.9787684 * x + 1.9161415 * y + .033454 * z), lrgb2rgb(.0719453 * x - .2289914 * y + 1.4052427 * z), this.opacity);
		}
	}));
	function xyz2lab(t) {
		return t > t3 ? Math.pow(t, 1 / 3) : t / t2 + t0;
	}
	function lab2xyz(t) {
		return t > t1 ? t * t * t : t2 * (t - t0);
	}
	function lrgb2rgb(x) {
		return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055);
	}
	function rgb2lrgb(x) {
		return (x /= 255) <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
	}
	function hclConvert(o) {
		if (o instanceof Hcl) return new Hcl(o.h, o.c, o.l, o.opacity);
		if (!(o instanceof Lab)) o = labConvert(o);
		if (o.a === 0 && o.b === 0) return new Hcl(NaN, 0 < o.l && o.l < 100 ? 0 : NaN, o.l, o.opacity);
		var h = Math.atan2(o.b, o.a) * degrees$1;
		return new Hcl(h < 0 ? h + 360 : h, Math.sqrt(o.a * o.a + o.b * o.b), o.l, o.opacity);
	}
	function hcl$1(h, c, l, opacity) {
		return arguments.length === 1 ? hclConvert(h) : new Hcl(h, c, l, opacity == null ? 1 : opacity);
	}
	function Hcl(h, c, l, opacity) {
		this.h = +h;
		this.c = +c;
		this.l = +l;
		this.opacity = +opacity;
	}
	function hcl2lab(o) {
		if (isNaN(o.h)) return new Lab(o.l, 0, 0, o.opacity);
		var h = o.h * radians;
		return new Lab(o.l, Math.cos(h) * o.c, Math.sin(h) * o.c, o.opacity);
	}
	define(Hcl, hcl$1, extend(Color, {
		brighter(k) {
			return new Hcl(this.h, this.c, this.l + K * (k == null ? 1 : k), this.opacity);
		},
		darker(k) {
			return new Hcl(this.h, this.c, this.l - K * (k == null ? 1 : k), this.opacity);
		},
		rgb() {
			return hcl2lab(this).rgb();
		}
	}));
	var A = -.14861;
	var B = 1.78277;
	var C = -.29227;
	var D = -.90649;
	var E = 1.97294;
	var ED = E * D;
	var EB = E * B;
	var BC_DA = B * C - D * A;
	function cubehelixConvert(o) {
		if (o instanceof Cubehelix) return new Cubehelix(o.h, o.s, o.l, o.opacity);
		if (!(o instanceof Rgb)) o = rgbConvert(o);
		var r = o.r / 255, g = o.g / 255, b = o.b / 255, l = (BC_DA * b + ED * r - EB * g) / (BC_DA + ED - EB), bl = b - l, k = (E * (g - l) - C * bl) / D, s = Math.sqrt(k * k + bl * bl) / (E * l * (1 - l)), h = s ? Math.atan2(k, bl) * degrees$1 - 120 : NaN;
		return new Cubehelix(h < 0 ? h + 360 : h, s, l, o.opacity);
	}
	function cubehelix$1(h, s, l, opacity) {
		return arguments.length === 1 ? cubehelixConvert(h) : new Cubehelix(h, s, l, opacity == null ? 1 : opacity);
	}
	function Cubehelix(h, s, l, opacity) {
		this.h = +h;
		this.s = +s;
		this.l = +l;
		this.opacity = +opacity;
	}
	define(Cubehelix, cubehelix$1, extend(Color, {
		brighter(k) {
			k = k == null ? brighter : Math.pow(brighter, k);
			return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
		},
		darker(k) {
			k = k == null ? darker : Math.pow(darker, k);
			return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
		},
		rgb() {
			var h = isNaN(this.h) ? 0 : (this.h + 120) * radians, l = +this.l, a = isNaN(this.s) ? 0 : this.s * l * (1 - l), cosh = Math.cos(h), sinh = Math.sin(h);
			return new Rgb(255 * (l + a * (A * cosh + B * sinh)), 255 * (l + a * (C * cosh + D * sinh)), 255 * (l + a * (E * cosh)), this.opacity);
		}
	}));
	var constant = (x) => () => x;
	function linear$1(a, d) {
		return function(t) {
			return a + t * d;
		};
	}
	function exponential(a, b, y) {
		return a = Math.pow(a, y), b = Math.pow(b, y) - a, y = 1 / y, function(t) {
			return Math.pow(a + t * b, y);
		};
	}
	function hue$1(a, b) {
		var d = b - a;
		return d ? linear$1(a, d > 180 || d < -180 ? d - 360 * Math.round(d / 360) : d) : constant(isNaN(a) ? b : a);
	}
	function gamma(y) {
		return (y = +y) === 1 ? nogamma : function(a, b) {
			return b - a ? exponential(a, b, y) : constant(isNaN(a) ? b : a);
		};
	}
	function nogamma(a, b) {
		var d = b - a;
		return d ? linear$1(a, d) : constant(isNaN(a) ? b : a);
	}
	var rgb = (function rgbGamma(y) {
		var color = gamma(y);
		function rgb(start, end) {
			var r = color((start = rgb$1(start)).r, (end = rgb$1(end)).r), g = color(start.g, end.g), b = color(start.b, end.b), opacity = nogamma(start.opacity, end.opacity);
			return function(t) {
				start.r = r(t);
				start.g = g(t);
				start.b = b(t);
				start.opacity = opacity(t);
				return start + "";
			};
		}
		rgb.gamma = rgbGamma;
		return rgb;
	})(1);
	function numberArray(a, b) {
		if (!b) b = [];
		var n = a ? Math.min(b.length, a.length) : 0, c = b.slice(), i;
		return function(t) {
			for (i = 0; i < n; ++i) c[i] = a[i] * (1 - t) + b[i] * t;
			return c;
		};
	}
	function isNumberArray(x) {
		return ArrayBuffer.isView(x) && !(x instanceof DataView);
	}
	function genericArray(a, b) {
		var nb = b ? b.length : 0, na = a ? Math.min(nb, a.length) : 0, x = new Array(na), c = new Array(nb), i = 0;
		for (; i < na; ++i) x[i] = value(a[i], b[i]);
		for (; i < nb; ++i) c[i] = b[i];
		return function(t) {
			for (i = 0; i < na; ++i) c[i] = x[i](t);
			return c;
		};
	}
	function date(a, b) {
		var d = /* @__PURE__ */ new Date();
		return a = +a, b = +b, function(t) {
			return d.setTime(a * (1 - t) + b * t), d;
		};
	}
	function number$2(a, b) {
		return a = +a, b = +b, function(t) {
			return a * (1 - t) + b * t;
		};
	}
	function object(a, b) {
		var i = {}, c = {}, k;
		if (a === null || typeof a !== "object") a = {};
		if (b === null || typeof b !== "object") b = {};
		for (k in b) if (k in a) i[k] = value(a[k], b[k]);
		else c[k] = b[k];
		return function(t) {
			for (k in i) c[k] = i[k](t);
			return c;
		};
	}
	var reA = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
	var reB = new RegExp(reA.source, "g");
	function zero$1(b) {
		return function() {
			return b;
		};
	}
	function one(b) {
		return function(t) {
			return b(t) + "";
		};
	}
	function string(a, b) {
		var bi = reA.lastIndex = reB.lastIndex = 0, am, bm, bs, i = -1, s = [], q = [];
		a = a + "", b = b + "";
		while ((am = reA.exec(a)) && (bm = reB.exec(b))) {
			if ((bs = bm.index) > bi) {
				bs = b.slice(bi, bs);
				if (s[i]) s[i] += bs;
				else s[++i] = bs;
			}
			if ((am = am[0]) === (bm = bm[0])) {
				if (s[i]) s[i] += bm;
				else s[++i] = bm;
			} else {
				s[++i] = null;
				q.push({
					i,
					x: number$2(am, bm)
				});
			}
			bi = reB.lastIndex;
		}
		if (bi < b.length) {
			bs = b.slice(bi);
			if (s[i]) s[i] += bs;
			else s[++i] = bs;
		}
		return s.length < 2 ? q[0] ? one(q[0].x) : zero$1(b) : (b = q.length, function(t) {
			for (var i = 0, o; i < b; ++i) s[(o = q[i]).i] = o.x(t);
			return s.join("");
		});
	}
	function value(a, b) {
		var t = typeof b, c;
		return b == null || t === "boolean" ? constant(b) : (t === "number" ? number$2 : t === "string" ? (c = color(b)) ? (b = c, rgb) : string : b instanceof color ? rgb : b instanceof Date ? date : isNumberArray(b) ? numberArray : Array.isArray(b) ? genericArray : typeof b.valueOf !== "function" && typeof b.toString !== "function" || isNaN(b) ? object : number$2)(a, b);
	}
	function round(a, b) {
		return a = +a, b = +b, function(t) {
			return Math.round(a * (1 - t) + b * t);
		};
	}
	var degrees = 180 / Math.PI;
	var identity$3 = {
		translateX: 0,
		translateY: 0,
		rotate: 0,
		skewX: 0,
		scaleX: 1,
		scaleY: 1
	};
	function decompose(a, b, c, d, e, f) {
		var scaleX, scaleY, skewX;
		if (scaleX = Math.sqrt(a * a + b * b)) a /= scaleX, b /= scaleX;
		if (skewX = a * c + b * d) c -= a * skewX, d -= b * skewX;
		if (scaleY = Math.sqrt(c * c + d * d)) c /= scaleY, d /= scaleY, skewX /= scaleY;
		if (a * d < b * c) a = -a, b = -b, skewX = -skewX, scaleX = -scaleX;
		return {
			translateX: e,
			translateY: f,
			rotate: Math.atan2(b, a) * degrees,
			skewX: Math.atan(skewX) * degrees,
			scaleX,
			scaleY
		};
	}
	var svgNode;
	function parseCss(value) {
		const m = new (typeof DOMMatrix === "function" ? DOMMatrix : WebKitCSSMatrix)(value + "");
		return m.isIdentity ? identity$3 : decompose(m.a, m.b, m.c, m.d, m.e, m.f);
	}
	function parseSvg(value) {
		if (value == null) return identity$3;
		if (!svgNode) svgNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
		svgNode.setAttribute("transform", value);
		if (!(value = svgNode.transform.baseVal.consolidate())) return identity$3;
		value = value.matrix;
		return decompose(value.a, value.b, value.c, value.d, value.e, value.f);
	}
	function interpolateTransform(parse, pxComma, pxParen, degParen) {
		function pop(s) {
			return s.length ? s.pop() + " " : "";
		}
		function translate(xa, ya, xb, yb, s, q) {
			if (xa !== xb || ya !== yb) {
				var i = s.push("translate(", null, pxComma, null, pxParen);
				q.push({
					i: i - 4,
					x: number$2(xa, xb)
				}, {
					i: i - 2,
					x: number$2(ya, yb)
				});
			} else if (xb || yb) s.push("translate(" + xb + pxComma + yb + pxParen);
		}
		function rotate(a, b, s, q) {
			if (a !== b) {
				if (a - b > 180) b += 360;
				else if (b - a > 180) a += 360;
				q.push({
					i: s.push(pop(s) + "rotate(", null, degParen) - 2,
					x: number$2(a, b)
				});
			} else if (b) s.push(pop(s) + "rotate(" + b + degParen);
		}
		function skewX(a, b, s, q) {
			if (a !== b) q.push({
				i: s.push(pop(s) + "skewX(", null, degParen) - 2,
				x: number$2(a, b)
			});
			else if (b) s.push(pop(s) + "skewX(" + b + degParen);
		}
		function scale(xa, ya, xb, yb, s, q) {
			if (xa !== xb || ya !== yb) {
				var i = s.push(pop(s) + "scale(", null, ",", null, ")");
				q.push({
					i: i - 4,
					x: number$2(xa, xb)
				}, {
					i: i - 2,
					x: number$2(ya, yb)
				});
			} else if (xb !== 1 || yb !== 1) s.push(pop(s) + "scale(" + xb + "," + yb + ")");
		}
		return function(a, b) {
			var s = [], q = [];
			a = parse(a), b = parse(b);
			translate(a.translateX, a.translateY, b.translateX, b.translateY, s, q);
			rotate(a.rotate, b.rotate, s, q);
			skewX(a.skewX, b.skewX, s, q);
			scale(a.scaleX, a.scaleY, b.scaleX, b.scaleY, s, q);
			a = b = null;
			return function(t) {
				var i = -1, n = q.length, o;
				while (++i < n) s[(o = q[i]).i] = o.x(t);
				return s.join("");
			};
		};
	}
	var interpolateTransformCss = interpolateTransform(parseCss, "px, ", "px)", "deg)");
	var interpolateTransformSvg = interpolateTransform(parseSvg, ", ", ")", ")");
	var epsilon2 = 1e-12;
	function cosh(x) {
		return ((x = Math.exp(x)) + 1 / x) / 2;
	}
	function sinh(x) {
		return ((x = Math.exp(x)) - 1 / x) / 2;
	}
	function tanh(x) {
		return ((x = Math.exp(2 * x)) - 1) / (x + 1);
	}
	var zoom = (function zoomRho(rho, rho2, rho4) {
		function zoom(p0, p1) {
			var ux0 = p0[0], uy0 = p0[1], w0 = p0[2], ux1 = p1[0], uy1 = p1[1], w1 = p1[2], dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, i, S;
			if (d2 < epsilon2) {
				S = Math.log(w1 / w0) / rho;
				i = function(t) {
					return [
						ux0 + t * dx,
						uy0 + t * dy,
						w0 * Math.exp(rho * t * S)
					];
				};
			} else {
				var d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1), b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
				S = (Math.log(Math.sqrt(b1 * b1 + 1) - b1) - r0) / rho;
				i = function(t) {
					var s = t * S, coshr0 = cosh(r0), u = w0 / (rho2 * d1) * (coshr0 * tanh(rho * s + r0) - sinh(r0));
					return [
						ux0 + u * dx,
						uy0 + u * dy,
						w0 * coshr0 / cosh(rho * s + r0)
					];
				};
			}
			i.duration = Math.abs(S) * 1e3 * rho / Math.SQRT2;
			return i;
		}
		zoom.rho = function(_) {
			var _1 = Math.max(.001, +_), _2 = _1 * _1;
			return zoomRho(_1, _2, _2 * _2);
		};
		return zoom;
	})(Math.SQRT2, 2, 4);
	function cubehelix(hue) {
		return (function cubehelixGamma(y) {
			y = +y;
			function cubehelix(start, end) {
				var h = hue((start = cubehelix$1(start)).h, (end = cubehelix$1(end)).h), s = nogamma(start.s, end.s), l = nogamma(start.l, end.l), opacity = nogamma(start.opacity, end.opacity);
				return function(t) {
					start.h = h(t);
					start.s = s(t);
					start.l = l(Math.pow(t, y));
					start.opacity = opacity(t);
					return start + "";
				};
			}
			cubehelix.gamma = cubehelixGamma;
			return cubehelix;
		})(1);
	}
	cubehelix(hue$1);
	cubehelix(nogamma);
	// node_modules/d3-timer/dist/d3-timer.mjs
	var frame = 0;
	var timeout$1 = 0;
	var interval$1 = 0;
	var pokeDelay = 1e3;
	var taskHead;
	var taskTail;
	var clockLast = 0;
	var clockNow = 0;
	var clockSkew = 0;
	var clock = typeof performance === "object" && performance.now ? performance : Date;
	var setFrame = typeof window === "object" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function(f) {
		setTimeout(f, 17);
	};
	function now() {
		return clockNow || (setFrame(clearNow), clockNow = clock.now() + clockSkew);
	}
	function clearNow() {
		clockNow = 0;
	}
	function Timer() {
		this._call = this._time = this._next = null;
	}
	Timer.prototype = timer.prototype = {
		constructor: Timer,
		restart: function(callback, delay, time) {
			if (typeof callback !== "function") throw new TypeError("callback is not a function");
			time = (time == null ? now() : +time) + (delay == null ? 0 : +delay);
			if (!this._next && taskTail !== this) {
				if (taskTail) taskTail._next = this;
				else taskHead = this;
				taskTail = this;
			}
			this._call = callback;
			this._time = time;
			sleep();
		},
		stop: function() {
			if (this._call) {
				this._call = null;
				this._time = 1e400;
				sleep();
			}
		}
	};
	function timer(callback, delay, time) {
		var t = new Timer();
		t.restart(callback, delay, time);
		return t;
	}
	function timerFlush() {
		now();
		++frame;
		var t = taskHead, e;
		while (t) {
			if ((e = clockNow - t._time) >= 0) t._call.call(void 0, e);
			t = t._next;
		}
		--frame;
	}
	function wake() {
		clockNow = (clockLast = clock.now()) + clockSkew;
		frame = timeout$1 = 0;
		try {
			timerFlush();
		} finally {
			frame = 0;
			nap();
			clockNow = 0;
		}
	}
	function poke() {
		var now = clock.now(), delay = now - clockLast;
		if (delay > pokeDelay) clockSkew -= delay, clockLast = now;
	}
	function nap() {
		var t0, t1 = taskHead, t2, time = 1e400;
		while (t1) if (t1._call) {
			if (time > t1._time) time = t1._time;
			t0 = t1, t1 = t1._next;
		} else {
			t2 = t1._next, t1._next = null;
			t1 = t0 ? t0._next = t2 : taskHead = t2;
		}
		taskTail = t0;
		sleep(time);
	}
	function sleep(time) {
		if (frame) return;
		if (timeout$1) timeout$1 = clearTimeout(timeout$1);
		if (time - clockNow > 24) {
			if (time < 1e400) timeout$1 = setTimeout(wake, Math.ceil(time - clock.now() - clockSkew) + 1);
			if (interval$1) interval$1 = clearInterval(interval$1);
		} else {
			if (!interval$1) clockLast = clock.now(), interval$1 = setInterval(poke, pokeDelay);
			frame = 1, setFrame(wake);
		}
	}
	function timeout(callback, delay, time) {
		var t = new Timer();
		delay = delay == null ? 0 : +delay;
		t.restart((elapsed) => {
			t.stop();
			callback(elapsed + delay);
		}, delay, time);
		return t;
	}
	// node_modules/d3-ease/dist/d3-ease.mjs
	function cubicInOut(t) {
		return ((t *= 2) <= 1 ? t * t * t : (t -= 2) * t * t + 2) / 2;
	}
	var exponent$1 = 3;
	(function custom(e) {
		e = +e;
		function polyIn(t) {
			return Math.pow(t, e);
		}
		polyIn.exponent = custom;
		return polyIn;
	})(exponent$1);
	(function custom(e) {
		e = +e;
		function polyOut(t) {
			return 1 - Math.pow(1 - t, e);
		}
		polyOut.exponent = custom;
		return polyOut;
	})(exponent$1);
	(function custom(e) {
		e = +e;
		function polyInOut(t) {
			return ((t *= 2) <= 1 ? Math.pow(t, e) : 2 - Math.pow(2 - t, e)) / 2;
		}
		polyInOut.exponent = custom;
		return polyInOut;
	})(exponent$1);
	function tpmt(x) {
		return (Math.pow(2, -10 * x) - .0009765625) * 1.0009775171065494;
	}
	var b1 = 4 / 11;
	1 / b1 / b1;
	var overshoot = 1.70158;
	(function custom(s) {
		s = +s;
		function backIn(t) {
			return (t = +t) * t * (s * (t - 1) + t);
		}
		backIn.overshoot = custom;
		return backIn;
	})(overshoot);
	(function custom(s) {
		s = +s;
		function backOut(t) {
			return --t * t * ((t + 1) * s + t) + 1;
		}
		backOut.overshoot = custom;
		return backOut;
	})(overshoot);
	(function custom(s) {
		s = +s;
		function backInOut(t) {
			return ((t *= 2) < 1 ? t * t * ((s + 1) * t - s) : (t -= 2) * t * ((s + 1) * t + s) + 2) / 2;
		}
		backInOut.overshoot = custom;
		return backInOut;
	})(overshoot);
	var tau$1 = 2 * Math.PI;
	var amplitude = 1;
	var period = .3;
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau$1);
		function elasticIn(t) {
			return a * tpmt(- --t) * Math.sin((s - t) / p);
		}
		elasticIn.amplitude = function(a) {
			return custom(a, p * tau$1);
		};
		elasticIn.period = function(p) {
			return custom(a, p);
		};
		return elasticIn;
	})(amplitude, period);
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau$1);
		function elasticOut(t) {
			return 1 - a * tpmt(t = +t) * Math.sin((t + s) / p);
		}
		elasticOut.amplitude = function(a) {
			return custom(a, p * tau$1);
		};
		elasticOut.period = function(p) {
			return custom(a, p);
		};
		return elasticOut;
	})(amplitude, period);
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau$1);
		function elasticInOut(t) {
			return ((t = t * 2 - 1) < 0 ? a * tpmt(-t) * Math.sin((s - t) / p) : 2 - a * tpmt(t) * Math.sin((s + t) / p)) / 2;
		}
		elasticInOut.amplitude = function(a) {
			return custom(a, p * tau$1);
		};
		elasticInOut.period = function(p) {
			return custom(a, p);
		};
		return elasticInOut;
	})(amplitude, period);
	// node_modules/d3-transition/dist/d3-transition.mjs
	var emptyOn = dispatch("start", "end", "cancel", "interrupt");
	var emptyTween = [];
	var CREATED = 0;
	var SCHEDULED = 1;
	var STARTING = 2;
	var STARTED = 3;
	var RUNNING = 4;
	var ENDING = 5;
	var ENDED = 6;
	function schedule(node, name, id, index, group, timing) {
		var schedules = node.__transition;
		if (!schedules) node.__transition = {};
		else if (id in schedules) return;
		create(node, id, {
			name,
			index,
			group,
			on: emptyOn,
			tween: emptyTween,
			time: timing.time,
			delay: timing.delay,
			duration: timing.duration,
			ease: timing.ease,
			timer: null,
			state: CREATED
		});
	}
	function init(node, id) {
		var schedule = get(node, id);
		if (schedule.state > CREATED) throw new Error("too late; already scheduled");
		return schedule;
	}
	function set(node, id) {
		var schedule = get(node, id);
		if (schedule.state > STARTED) throw new Error("too late; already running");
		return schedule;
	}
	function get(node, id) {
		var schedule = node.__transition;
		if (!schedule || !(schedule = schedule[id])) throw new Error("transition not found");
		return schedule;
	}
	function create(node, id, self) {
		var schedules = node.__transition, tween;
		schedules[id] = self;
		self.timer = timer(schedule, 0, self.time);
		function schedule(elapsed) {
			self.state = SCHEDULED;
			self.timer.restart(start, self.delay, self.time);
			if (self.delay <= elapsed) start(elapsed - self.delay);
		}
		function start(elapsed) {
			var i, j, n, o;
			if (self.state !== SCHEDULED) return stop();
			for (i in schedules) {
				o = schedules[i];
				if (o.name !== self.name) continue;
				if (o.state === STARTED) return timeout(start);
				if (o.state === RUNNING) {
					o.state = ENDED;
					o.timer.stop();
					o.on.call("interrupt", node, node.__data__, o.index, o.group);
					delete schedules[i];
				} else if (+i < id) {
					o.state = ENDED;
					o.timer.stop();
					o.on.call("cancel", node, node.__data__, o.index, o.group);
					delete schedules[i];
				}
			}
			timeout(function() {
				if (self.state === STARTED) {
					self.state = RUNNING;
					self.timer.restart(tick, self.delay, self.time);
					tick(elapsed);
				}
			});
			self.state = STARTING;
			self.on.call("start", node, node.__data__, self.index, self.group);
			if (self.state !== STARTING) return;
			self.state = STARTED;
			tween = new Array(n = self.tween.length);
			for (i = 0, j = -1; i < n; ++i) if (o = self.tween[i].value.call(node, node.__data__, self.index, self.group)) tween[++j] = o;
			tween.length = j + 1;
		}
		function tick(elapsed) {
			var t = elapsed < self.duration ? self.ease.call(null, elapsed / self.duration) : (self.timer.restart(stop), self.state = ENDING, 1), i = -1, n = tween.length;
			while (++i < n) tween[i].call(node, t);
			if (self.state === ENDING) {
				self.on.call("end", node, node.__data__, self.index, self.group);
				stop();
			}
		}
		function stop() {
			self.state = ENDED;
			self.timer.stop();
			delete schedules[id];
			for (var i in schedules) return;
			delete node.__transition;
		}
	}
	function interrupt(node, name) {
		var schedules = node.__transition, schedule, active, empty = true, i;
		if (!schedules) return;
		name = name == null ? null : name + "";
		for (i in schedules) {
			if ((schedule = schedules[i]).name !== name) {
				empty = false;
				continue;
			}
			active = schedule.state > STARTING && schedule.state < ENDING;
			schedule.state = ENDED;
			schedule.timer.stop();
			schedule.on.call(active ? "interrupt" : "cancel", node, node.__data__, schedule.index, schedule.group);
			delete schedules[i];
		}
		if (empty) delete node.__transition;
	}
	function selection_interrupt(name) {
		return this.each(function() {
			interrupt(this, name);
		});
	}
	function tweenRemove(id, name) {
		var tween0, tween1;
		return function() {
			var schedule = set(this, id), tween = schedule.tween;
			if (tween !== tween0) {
				tween1 = tween0 = tween;
				for (var i = 0, n = tween1.length; i < n; ++i) if (tween1[i].name === name) {
					tween1 = tween1.slice();
					tween1.splice(i, 1);
					break;
				}
			}
			schedule.tween = tween1;
		};
	}
	function tweenFunction(id, name, value) {
		var tween0, tween1;
		if (typeof value !== "function") throw new Error();
		return function() {
			var schedule = set(this, id), tween = schedule.tween;
			if (tween !== tween0) {
				tween1 = (tween0 = tween).slice();
				for (var t = {
					name,
					value
				}, i = 0, n = tween1.length; i < n; ++i) if (tween1[i].name === name) {
					tween1[i] = t;
					break;
				}
				if (i === n) tween1.push(t);
			}
			schedule.tween = tween1;
		};
	}
	function transition_tween(name, value) {
		var id = this._id;
		name += "";
		if (arguments.length < 2) {
			var tween = get(this.node(), id).tween;
			for (var i = 0, n = tween.length, t; i < n; ++i) if ((t = tween[i]).name === name) return t.value;
			return null;
		}
		return this.each((value == null ? tweenRemove : tweenFunction)(id, name, value));
	}
	function tweenValue(transition, name, value) {
		var id = transition._id;
		transition.each(function() {
			var schedule = set(this, id);
			(schedule.value || (schedule.value = {}))[name] = value.apply(this, arguments);
		});
		return function(node) {
			return get(node, id).value[name];
		};
	}
	function interpolate(a, b) {
		var c;
		return (typeof b === "number" ? number$2 : b instanceof color ? rgb : (c = color(b)) ? (b = c, rgb) : string)(a, b);
	}
	function attrRemove(name) {
		return function() {
			this.removeAttribute(name);
		};
	}
	function attrRemoveNS(fullname) {
		return function() {
			this.removeAttributeNS(fullname.space, fullname.local);
		};
	}
	function attrConstant(name, interpolate, value1) {
		var string00, string1 = value1 + "", interpolate0;
		return function() {
			var string0 = this.getAttribute(name);
			return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
		};
	}
	function attrConstantNS(fullname, interpolate, value1) {
		var string00, string1 = value1 + "", interpolate0;
		return function() {
			var string0 = this.getAttributeNS(fullname.space, fullname.local);
			return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
		};
	}
	function attrFunction(name, interpolate, value) {
		var string00, string10, interpolate0;
		return function() {
			var string0, value1 = value(this), string1;
			if (value1 == null) return void this.removeAttribute(name);
			string0 = this.getAttribute(name);
			string1 = value1 + "";
			return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
		};
	}
	function attrFunctionNS(fullname, interpolate, value) {
		var string00, string10, interpolate0;
		return function() {
			var string0, value1 = value(this), string1;
			if (value1 == null) return void this.removeAttributeNS(fullname.space, fullname.local);
			string0 = this.getAttributeNS(fullname.space, fullname.local);
			string1 = value1 + "";
			return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
		};
	}
	function transition_attr(name, value) {
		var fullname = namespace_default(name), i = fullname === "transform" ? interpolateTransformSvg : interpolate;
		return this.attrTween(name, typeof value === "function" ? (fullname.local ? attrFunctionNS : attrFunction)(fullname, i, tweenValue(this, "attr." + name, value)) : value == null ? (fullname.local ? attrRemoveNS : attrRemove)(fullname) : (fullname.local ? attrConstantNS : attrConstant)(fullname, i, value));
	}
	function attrInterpolate(name, i) {
		return function(t) {
			this.setAttribute(name, i.call(this, t));
		};
	}
	function attrInterpolateNS(fullname, i) {
		return function(t) {
			this.setAttributeNS(fullname.space, fullname.local, i.call(this, t));
		};
	}
	function attrTweenNS(fullname, value) {
		var t0, i0;
		function tween() {
			var i = value.apply(this, arguments);
			if (i !== i0) t0 = (i0 = i) && attrInterpolateNS(fullname, i);
			return t0;
		}
		tween._value = value;
		return tween;
	}
	function attrTween(name, value) {
		var t0, i0;
		function tween() {
			var i = value.apply(this, arguments);
			if (i !== i0) t0 = (i0 = i) && attrInterpolate(name, i);
			return t0;
		}
		tween._value = value;
		return tween;
	}
	function transition_attrTween(name, value) {
		var key = "attr." + name;
		if (arguments.length < 2) return (key = this.tween(key)) && key._value;
		if (value == null) return this.tween(key, null);
		if (typeof value !== "function") throw new Error();
		var fullname = namespace_default(name);
		return this.tween(key, (fullname.local ? attrTweenNS : attrTween)(fullname, value));
	}
	function delayFunction(id, value) {
		return function() {
			init(this, id).delay = +value.apply(this, arguments);
		};
	}
	function delayConstant(id, value) {
		return value = +value, function() {
			init(this, id).delay = value;
		};
	}
	function transition_delay(value) {
		var id = this._id;
		return arguments.length ? this.each((typeof value === "function" ? delayFunction : delayConstant)(id, value)) : get(this.node(), id).delay;
	}
	function durationFunction(id, value) {
		return function() {
			set(this, id).duration = +value.apply(this, arguments);
		};
	}
	function durationConstant(id, value) {
		return value = +value, function() {
			set(this, id).duration = value;
		};
	}
	function transition_duration(value) {
		var id = this._id;
		return arguments.length ? this.each((typeof value === "function" ? durationFunction : durationConstant)(id, value)) : get(this.node(), id).duration;
	}
	function easeConstant(id, value) {
		if (typeof value !== "function") throw new Error();
		return function() {
			set(this, id).ease = value;
		};
	}
	function transition_ease(value) {
		var id = this._id;
		return arguments.length ? this.each(easeConstant(id, value)) : get(this.node(), id).ease;
	}
	function easeVarying(id, value) {
		return function() {
			var v = value.apply(this, arguments);
			if (typeof v !== "function") throw new Error();
			set(this, id).ease = v;
		};
	}
	function transition_easeVarying(value) {
		if (typeof value !== "function") throw new Error();
		return this.each(easeVarying(this._id, value));
	}
	function transition_filter(match) {
		if (typeof match !== "function") match = matcher_default(match);
		for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) if ((node = group[i]) && match.call(node, node.__data__, i, group)) subgroup.push(node);
		return new Transition(subgroups, this._parents, this._name, this._id);
	}
	function transition_merge(transition) {
		if (transition._id !== this._id) throw new Error();
		for (var groups0 = this._groups, groups1 = transition._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge = merges[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group0[i] || group1[i]) merge[i] = node;
		for (; j < m0; ++j) merges[j] = groups0[j];
		return new Transition(merges, this._parents, this._name, this._id);
	}
	function start$1(name) {
		return (name + "").trim().split(/^|\s+/).every(function(t) {
			var i = t.indexOf(".");
			if (i >= 0) t = t.slice(0, i);
			return !t || t === "start";
		});
	}
	function onFunction(id, name, listener) {
		var on0, on1, sit = start$1(name) ? init : set;
		return function() {
			var schedule = sit(this, id), on = schedule.on;
			if (on !== on0) (on1 = (on0 = on).copy()).on(name, listener);
			schedule.on = on1;
		};
	}
	function transition_on(name, listener) {
		var id = this._id;
		return arguments.length < 2 ? get(this.node(), id).on.on(name) : this.each(onFunction(id, name, listener));
	}
	function removeFunction(id) {
		return function() {
			var parent = this.parentNode;
			for (var i in this.__transition) if (+i !== id) return;
			if (parent) parent.removeChild(this);
		};
	}
	function transition_remove() {
		return this.on("end.remove", removeFunction(this._id));
	}
	function transition_select(select) {
		var name = this._name, id = this._id;
		if (typeof select !== "function") select = selector_default(select);
		for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) if ((node = group[i]) && (subnode = select.call(node, node.__data__, i, group))) {
			if ("__data__" in node) subnode.__data__ = node.__data__;
			subgroup[i] = subnode;
			schedule(subgroup[i], name, id, i, subgroup, get(node, id));
		}
		return new Transition(subgroups, this._parents, name, id);
	}
	function transition_selectAll(select) {
		var name = this._name, id = this._id;
		if (typeof select !== "function") select = selectorAll_default(select);
		for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
			for (var children = select.call(node, node.__data__, i, group), child, inherit = get(node, id), k = 0, l = children.length; k < l; ++k) if (child = children[k]) schedule(child, name, id, k, children, inherit);
			subgroups.push(children);
			parents.push(node);
		}
		return new Transition(subgroups, parents, name, id);
	}
	var Selection = selection.prototype.constructor;
	function transition_selection() {
		return new Selection(this._groups, this._parents);
	}
	function styleNull(name, interpolate) {
		var string00, string10, interpolate0;
		return function() {
			var string0 = styleValue(this, name), string1 = (this.style.removeProperty(name), styleValue(this, name));
			return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : interpolate0 = interpolate(string00 = string0, string10 = string1);
		};
	}
	function styleRemove(name) {
		return function() {
			this.style.removeProperty(name);
		};
	}
	function styleConstant(name, interpolate, value1) {
		var string00, string1 = value1 + "", interpolate0;
		return function() {
			var string0 = styleValue(this, name);
			return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
		};
	}
	function styleFunction(name, interpolate, value) {
		var string00, string10, interpolate0;
		return function() {
			var string0 = styleValue(this, name), value1 = value(this), string1 = value1 + "";
			if (value1 == null) string1 = value1 = (this.style.removeProperty(name), styleValue(this, name));
			return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
		};
	}
	function styleMaybeRemove(id, name) {
		var on0, on1, listener0, key = "style." + name, event = "end." + key, remove;
		return function() {
			var schedule = set(this, id), on = schedule.on, listener = schedule.value[key] == null ? remove || (remove = styleRemove(name)) : void 0;
			if (on !== on0 || listener0 !== listener) (on1 = (on0 = on).copy()).on(event, listener0 = listener);
			schedule.on = on1;
		};
	}
	function transition_style(name, value, priority) {
		var i = (name += "") === "transform" ? interpolateTransformCss : interpolate;
		return value == null ? this.styleTween(name, styleNull(name, i)).on("end.style." + name, styleRemove(name)) : typeof value === "function" ? this.styleTween(name, styleFunction(name, i, tweenValue(this, "style." + name, value))).each(styleMaybeRemove(this._id, name)) : this.styleTween(name, styleConstant(name, i, value), priority).on("end.style." + name, null);
	}
	function styleInterpolate(name, i, priority) {
		return function(t) {
			this.style.setProperty(name, i.call(this, t), priority);
		};
	}
	function styleTween(name, value, priority) {
		var t, i0;
		function tween() {
			var i = value.apply(this, arguments);
			if (i !== i0) t = (i0 = i) && styleInterpolate(name, i, priority);
			return t;
		}
		tween._value = value;
		return tween;
	}
	function transition_styleTween(name, value, priority) {
		var key = "style." + (name += "");
		if (arguments.length < 2) return (key = this.tween(key)) && key._value;
		if (value == null) return this.tween(key, null);
		if (typeof value !== "function") throw new Error();
		return this.tween(key, styleTween(name, value, priority == null ? "" : priority));
	}
	function textConstant(value) {
		return function() {
			this.textContent = value;
		};
	}
	function textFunction(value) {
		return function() {
			var value1 = value(this);
			this.textContent = value1 == null ? "" : value1;
		};
	}
	function transition_text(value) {
		return this.tween("text", typeof value === "function" ? textFunction(tweenValue(this, "text", value)) : textConstant(value == null ? "" : value + ""));
	}
	function textInterpolate(i) {
		return function(t) {
			this.textContent = i.call(this, t);
		};
	}
	function textTween(value) {
		var t0, i0;
		function tween() {
			var i = value.apply(this, arguments);
			if (i !== i0) t0 = (i0 = i) && textInterpolate(i);
			return t0;
		}
		tween._value = value;
		return tween;
	}
	function transition_textTween(value) {
		var key = "text";
		if (arguments.length < 1) return (key = this.tween(key)) && key._value;
		if (value == null) return this.tween(key, null);
		if (typeof value !== "function") throw new Error();
		return this.tween(key, textTween(value));
	}
	function transition_transition() {
		var name = this._name, id0 = this._id, id1 = newId();
		for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
			var inherit = get(node, id0);
			schedule(node, name, id1, i, group, {
				time: inherit.time + inherit.delay + inherit.duration,
				delay: 0,
				duration: inherit.duration,
				ease: inherit.ease
			});
		}
		return new Transition(groups, this._parents, name, id1);
	}
	function transition_end() {
		var on0, on1, that = this, id = that._id, size = that.size();
		return new Promise(function(resolve, reject) {
			var cancel = { value: reject }, end = { value: function() {
				if (--size === 0) resolve();
			} };
			that.each(function() {
				var schedule = set(this, id), on = schedule.on;
				if (on !== on0) {
					on1 = (on0 = on).copy();
					on1._.cancel.push(cancel);
					on1._.interrupt.push(cancel);
					on1._.end.push(end);
				}
				schedule.on = on1;
			});
			if (size === 0) resolve();
		});
	}
	var id = 0;
	function Transition(groups, parents, name, id) {
		this._groups = groups;
		this._parents = parents;
		this._name = name;
		this._id = id;
	}
	function transition(name) {
		return selection().transition(name);
	}
	function newId() {
		return ++id;
	}
	var selection_prototype = selection.prototype;
	Transition.prototype = transition.prototype = {
		constructor: Transition,
		select: transition_select,
		selectAll: transition_selectAll,
		selectChild: selection_prototype.selectChild,
		selectChildren: selection_prototype.selectChildren,
		filter: transition_filter,
		merge: transition_merge,
		selection: transition_selection,
		transition: transition_transition,
		call: selection_prototype.call,
		nodes: selection_prototype.nodes,
		node: selection_prototype.node,
		size: selection_prototype.size,
		empty: selection_prototype.empty,
		each: selection_prototype.each,
		on: transition_on,
		attr: transition_attr,
		attrTween: transition_attrTween,
		style: transition_style,
		styleTween: transition_styleTween,
		text: transition_text,
		textTween: transition_textTween,
		remove: transition_remove,
		tween: transition_tween,
		delay: transition_delay,
		duration: transition_duration,
		ease: transition_ease,
		easeVarying: transition_easeVarying,
		end: transition_end,
		[Symbol.iterator]: selection_prototype[Symbol.iterator]
	};
	var defaultTiming = {
		time: null,
		delay: 0,
		duration: 250,
		ease: cubicInOut
	};
	function inherit(node, id) {
		var timing;
		while (!(timing = node.__transition) || !(timing = timing[id])) if (!(node = node.parentNode)) throw new Error(`transition ${id} not found`);
		return timing;
	}
	function selection_transition(name) {
		var id, timing;
		if (name instanceof Transition) id = name._id, name = name._name;
		else id = newId(), (timing = defaultTiming).time = now(), name = name == null ? null : name + "";
		for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) schedule(node, name, id, i, group, timing || inherit(node, id));
		return new Transition(groups, this._parents, name, id);
	}
	selection.prototype.interrupt = selection_interrupt;
	selection.prototype.transition = selection_transition;
	// node_modules/d3-zoom/src/constant.js
	var constant_default$1 = (x) => () => x;
	// node_modules/d3-zoom/src/event.js
	function ZoomEvent(type, { sourceEvent, target, transform, dispatch }) {
		Object.defineProperties(this, {
			type: {
				value: type,
				enumerable: true,
				configurable: true
			},
			sourceEvent: {
				value: sourceEvent,
				enumerable: true,
				configurable: true
			},
			target: {
				value: target,
				enumerable: true,
				configurable: true
			},
			transform: {
				value: transform,
				enumerable: true,
				configurable: true
			},
			_: { value: dispatch }
		});
	}
	// node_modules/d3-zoom/src/transform.js
	function Transform(k, x, y) {
		this.k = k;
		this.x = x;
		this.y = y;
	}
	Transform.prototype = {
		constructor: Transform,
		scale: function(k) {
			return k === 1 ? this : new Transform(this.k * k, this.x, this.y);
		},
		translate: function(x, y) {
			return x === 0 & y === 0 ? this : new Transform(this.k, this.x + this.k * x, this.y + this.k * y);
		},
		apply: function(point) {
			return [point[0] * this.k + this.x, point[1] * this.k + this.y];
		},
		applyX: function(x) {
			return x * this.k + this.x;
		},
		applyY: function(y) {
			return y * this.k + this.y;
		},
		invert: function(location) {
			return [(location[0] - this.x) / this.k, (location[1] - this.y) / this.k];
		},
		invertX: function(x) {
			return (x - this.x) / this.k;
		},
		invertY: function(y) {
			return (y - this.y) / this.k;
		},
		rescaleX: function(x) {
			return x.copy().domain(x.range().map(this.invertX, this).map(x.invert, x));
		},
		rescaleY: function(y) {
			return y.copy().domain(y.range().map(this.invertY, this).map(y.invert, y));
		},
		toString: function() {
			return "translate(" + this.x + "," + this.y + ") scale(" + this.k + ")";
		}
	};
	var identity$2 = new Transform(1, 0, 0);
	transform.prototype = Transform.prototype;
	function transform(node) {
		while (!node.__zoom) if (!(node = node.parentNode)) return identity$2;
		return node.__zoom;
	}
	// node_modules/d3-zoom/src/noevent.js
	function nopropagation(event) {
		event.stopImmediatePropagation();
	}
	function noevent_default(event) {
		event.preventDefault();
		event.stopImmediatePropagation();
	}
	// node_modules/d3-zoom/src/zoom.js
	function defaultFilter(event) {
		return (!event.ctrlKey || event.type === "wheel") && !event.button;
	}
	function defaultExtent() {
		var e = this;
		if (e instanceof SVGElement) {
			e = e.ownerSVGElement || e;
			if (e.hasAttribute("viewBox")) {
				e = e.viewBox.baseVal;
				return [[e.x, e.y], [e.x + e.width, e.y + e.height]];
			}
			return [[0, 0], [e.width.baseVal.value, e.height.baseVal.value]];
		}
		return [[0, 0], [e.clientWidth, e.clientHeight]];
	}
	function defaultTransform() {
		return this.__zoom || identity$2;
	}
	function defaultWheelDelta(event) {
		return -event.deltaY * (event.deltaMode === 1 ? .05 : event.deltaMode ? 1 : .002) * (event.ctrlKey ? 10 : 1);
	}
	function defaultTouchable() {
		return navigator.maxTouchPoints || "ontouchstart" in this;
	}
	function defaultConstrain(transform, extent, translateExtent) {
		var dx0 = transform.invertX(extent[0][0]) - translateExtent[0][0], dx1 = transform.invertX(extent[1][0]) - translateExtent[1][0], dy0 = transform.invertY(extent[0][1]) - translateExtent[0][1], dy1 = transform.invertY(extent[1][1]) - translateExtent[1][1];
		return transform.translate(dx1 > dx0 ? (dx0 + dx1) / 2 : Math.min(0, dx0) || Math.max(0, dx1), dy1 > dy0 ? (dy0 + dy1) / 2 : Math.min(0, dy0) || Math.max(0, dy1));
	}
	function zoom_default() {
		var filter = defaultFilter, extent = defaultExtent, constrain = defaultConstrain, wheelDelta = defaultWheelDelta, touchable = defaultTouchable, scaleExtent = [0, 1e400], translateExtent = [[-1e400, -1e400], [1e400, 1e400]], duration = 250, interpolate = zoom, listeners = dispatch("start", "zoom", "end"), touchstarting, touchfirst, touchending, touchDelay = 500, wheelDelay = 150, clickDistance2 = 0, tapDistance = 10;
		function zoom$1(selection) {
			selection.property("__zoom", defaultTransform).on("wheel.zoom", wheeled, { passive: false }).on("mousedown.zoom", mousedowned).on("dblclick.zoom", dblclicked).filter(touchable).on("touchstart.zoom", touchstarted).on("touchmove.zoom", touchmoved).on("touchend.zoom touchcancel.zoom", touchended).style("-webkit-tap-highlight-color", "rgba(0,0,0,0)");
		}
		zoom$1.transform = function(collection, transform, point, event) {
			var selection = collection.selection ? collection.selection() : collection;
			selection.property("__zoom", defaultTransform);
			if (collection !== selection) schedule(collection, transform, point, event);
			else selection.interrupt().each(function() {
				gesture(this, arguments).event(event).start().zoom(null, typeof transform === "function" ? transform.apply(this, arguments) : transform).end();
			});
		};
		zoom$1.scaleBy = function(selection, k, p, event) {
			zoom$1.scaleTo(selection, function() {
				return this.__zoom.k * (typeof k === "function" ? k.apply(this, arguments) : k);
			}, p, event);
		};
		zoom$1.scaleTo = function(selection, k, p, event) {
			zoom$1.transform(selection, function() {
				var e = extent.apply(this, arguments), t0 = this.__zoom, p0 = p == null ? centroid(e) : typeof p === "function" ? p.apply(this, arguments) : p, p1 = t0.invert(p0), k1 = typeof k === "function" ? k.apply(this, arguments) : k;
				return constrain(translate(scale(t0, k1), p0, p1), e, translateExtent);
			}, p, event);
		};
		zoom$1.translateBy = function(selection, x, y, event) {
			zoom$1.transform(selection, function() {
				return constrain(this.__zoom.translate(typeof x === "function" ? x.apply(this, arguments) : x, typeof y === "function" ? y.apply(this, arguments) : y), extent.apply(this, arguments), translateExtent);
			}, null, event);
		};
		zoom$1.translateTo = function(selection, x, y, p, event) {
			zoom$1.transform(selection, function() {
				var e = extent.apply(this, arguments), t = this.__zoom, p0 = p == null ? centroid(e) : typeof p === "function" ? p.apply(this, arguments) : p;
				return constrain(identity$2.translate(p0[0], p0[1]).scale(t.k).translate(typeof x === "function" ? -x.apply(this, arguments) : -x, typeof y === "function" ? -y.apply(this, arguments) : -y), e, translateExtent);
			}, p, event);
		};
		function scale(transform, k) {
			k = Math.max(scaleExtent[0], Math.min(scaleExtent[1], k));
			return k === transform.k ? transform : new Transform(k, transform.x, transform.y);
		}
		function translate(transform, p0, p1) {
			var x = p0[0] - p1[0] * transform.k, y = p0[1] - p1[1] * transform.k;
			return x === transform.x && y === transform.y ? transform : new Transform(transform.k, x, y);
		}
		function centroid(extent) {
			return [(+extent[0][0] + +extent[1][0]) / 2, (+extent[0][1] + +extent[1][1]) / 2];
		}
		function schedule(transition, transform, point, event) {
			transition.on("start.zoom", function() {
				gesture(this, arguments).event(event).start();
			}).on("interrupt.zoom end.zoom", function() {
				gesture(this, arguments).event(event).end();
			}).tween("zoom", function() {
				var that = this, args = arguments, g = gesture(that, args).event(event), e = extent.apply(that, args), p = point == null ? centroid(e) : typeof point === "function" ? point.apply(that, args) : point, w = Math.max(e[1][0] - e[0][0], e[1][1] - e[0][1]), a = that.__zoom, b = typeof transform === "function" ? transform.apply(that, args) : transform, i = interpolate(a.invert(p).concat(w / a.k), b.invert(p).concat(w / b.k));
				return function(t) {
					if (t === 1) t = b;
					else {
						var l = i(t), k = w / l[2];
						t = new Transform(k, p[0] - l[0] * k, p[1] - l[1] * k);
					}
					g.zoom(null, t);
				};
			});
		}
		function gesture(that, args, clean) {
			return !clean && that.__zooming || new Gesture(that, args);
		}
		function Gesture(that, args) {
			this.that = that;
			this.args = args;
			this.active = 0;
			this.sourceEvent = null;
			this.extent = extent.apply(that, args);
			this.taps = 0;
		}
		Gesture.prototype = {
			event: function(event) {
				if (event) this.sourceEvent = event;
				return this;
			},
			start: function() {
				if (++this.active === 1) {
					this.that.__zooming = this;
					this.emit("start");
				}
				return this;
			},
			zoom: function(key, transform) {
				if (this.mouse && key !== "mouse") this.mouse[1] = transform.invert(this.mouse[0]);
				if (this.touch0 && key !== "touch") this.touch0[1] = transform.invert(this.touch0[0]);
				if (this.touch1 && key !== "touch") this.touch1[1] = transform.invert(this.touch1[0]);
				this.that.__zoom = transform;
				this.emit("zoom");
				return this;
			},
			end: function() {
				if (--this.active === 0) {
					delete this.that.__zooming;
					this.emit("end");
				}
				return this;
			},
			emit: function(type) {
				var d = select_default(this.that).datum();
				listeners.call(type, this.that, new ZoomEvent(type, {
					sourceEvent: this.sourceEvent,
					target: zoom$1,
					type,
					transform: this.that.__zoom,
					dispatch: listeners
				}), d);
			}
		};
		function wheeled(event, ...args) {
			if (!filter.apply(this, arguments)) return;
			var g = gesture(this, args).event(event), t = this.__zoom, k = Math.max(scaleExtent[0], Math.min(scaleExtent[1], t.k * Math.pow(2, wheelDelta.apply(this, arguments)))), p = pointer_default(event);
			if (g.wheel) {
				if (g.mouse[0][0] !== p[0] || g.mouse[0][1] !== p[1]) g.mouse[1] = t.invert(g.mouse[0] = p);
				clearTimeout(g.wheel);
			} else if (t.k === k) return;
			else {
				g.mouse = [p, t.invert(p)];
				interrupt(this);
				g.start();
			}
			noevent_default(event);
			g.wheel = setTimeout(wheelidled, wheelDelay);
			g.zoom("mouse", constrain(translate(scale(t, k), g.mouse[0], g.mouse[1]), g.extent, translateExtent));
			function wheelidled() {
				g.wheel = null;
				g.end();
			}
		}
		function mousedowned(event, ...args) {
			if (touchending || !filter.apply(this, arguments)) return;
			var currentTarget = event.currentTarget, g = gesture(this, args, true).event(event), v = select_default(event.view).on("mousemove.zoom", mousemoved, true).on("mouseup.zoom", mouseupped, true), p = pointer_default(event, currentTarget), x0 = event.clientX, y0 = event.clientY;
			nodrag(event.view);
			nopropagation(event);
			g.mouse = [p, this.__zoom.invert(p)];
			interrupt(this);
			g.start();
			function mousemoved(event) {
				noevent_default(event);
				if (!g.moved) {
					var dx = event.clientX - x0, dy = event.clientY - y0;
					g.moved = dx * dx + dy * dy > clickDistance2;
				}
				g.event(event).zoom("mouse", constrain(translate(g.that.__zoom, g.mouse[0] = pointer_default(event, currentTarget), g.mouse[1]), g.extent, translateExtent));
			}
			function mouseupped(event) {
				v.on("mousemove.zoom mouseup.zoom", null);
				yesdrag(event.view, g.moved);
				noevent_default(event);
				g.event(event).end();
			}
		}
		function dblclicked(event, ...args) {
			if (!filter.apply(this, arguments)) return;
			var t0 = this.__zoom, p0 = pointer_default(event.changedTouches ? event.changedTouches[0] : event, this), p1 = t0.invert(p0), k1 = t0.k * (event.shiftKey ? .5 : 2), t1 = constrain(translate(scale(t0, k1), p0, p1), extent.apply(this, args), translateExtent);
			noevent_default(event);
			if (duration > 0) select_default(this).transition().duration(duration).call(schedule, t1, p0, event);
			else select_default(this).call(zoom$1.transform, t1, p0, event);
		}
		function touchstarted(event, ...args) {
			if (!filter.apply(this, arguments)) return;
			var touches = event.touches, n = touches.length, g = gesture(this, args, event.changedTouches.length === n).event(event), started, i, t, p;
			nopropagation(event);
			for (i = 0; i < n; ++i) {
				t = touches[i], p = pointer_default(t, this);
				p = [
					p,
					this.__zoom.invert(p),
					t.identifier
				];
				if (!g.touch0) g.touch0 = p, started = true, g.taps = 1 + !!touchstarting;
				else if (!g.touch1 && g.touch0[2] !== p[2]) g.touch1 = p, g.taps = 0;
			}
			if (touchstarting) touchstarting = clearTimeout(touchstarting);
			if (started) {
				if (g.taps < 2) touchfirst = p[0], touchstarting = setTimeout(function() {
					touchstarting = null;
				}, touchDelay);
				interrupt(this);
				g.start();
			}
		}
		function touchmoved(event, ...args) {
			if (!this.__zooming) return;
			var g = gesture(this, args).event(event), touches = event.changedTouches, n = touches.length, i, t, p, l;
			noevent_default(event);
			for (i = 0; i < n; ++i) {
				t = touches[i], p = pointer_default(t, this);
				if (g.touch0 && g.touch0[2] === t.identifier) g.touch0[0] = p;
				else if (g.touch1 && g.touch1[2] === t.identifier) g.touch1[0] = p;
			}
			t = g.that.__zoom;
			if (g.touch1) {
				var p0 = g.touch0[0], l0 = g.touch0[1], p1 = g.touch1[0], l1 = g.touch1[1], dp = (dp = p1[0] - p0[0]) * dp + (dp = p1[1] - p0[1]) * dp, dl = (dl = l1[0] - l0[0]) * dl + (dl = l1[1] - l0[1]) * dl;
				t = scale(t, Math.sqrt(dp / dl));
				p = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
				l = [(l0[0] + l1[0]) / 2, (l0[1] + l1[1]) / 2];
			} else if (g.touch0) p = g.touch0[0], l = g.touch0[1];
			else return;
			g.zoom("touch", constrain(translate(t, p, l), g.extent, translateExtent));
		}
		function touchended(event, ...args) {
			if (!this.__zooming) return;
			var g = gesture(this, args).event(event), touches = event.changedTouches, n = touches.length, i, t;
			nopropagation(event);
			if (touchending) clearTimeout(touchending);
			touchending = setTimeout(function() {
				touchending = null;
			}, touchDelay);
			for (i = 0; i < n; ++i) {
				t = touches[i];
				if (g.touch0 && g.touch0[2] === t.identifier) delete g.touch0;
				else if (g.touch1 && g.touch1[2] === t.identifier) delete g.touch1;
			}
			if (g.touch1 && !g.touch0) g.touch0 = g.touch1, delete g.touch1;
			if (g.touch0) g.touch0[1] = this.__zoom.invert(g.touch0[0]);
			else {
				g.end();
				if (g.taps === 2) {
					t = pointer_default(t, this);
					if (Math.hypot(touchfirst[0] - t[0], touchfirst[1] - t[1]) < tapDistance) {
						var p = select_default(this).on("dblclick.zoom");
						if (p) p.apply(this, arguments);
					}
				}
			}
		}
		zoom$1.wheelDelta = function(_) {
			return arguments.length ? (wheelDelta = typeof _ === "function" ? _ : constant_default$1(+_), zoom$1) : wheelDelta;
		};
		zoom$1.filter = function(_) {
			return arguments.length ? (filter = typeof _ === "function" ? _ : constant_default$1(!!_), zoom$1) : filter;
		};
		zoom$1.touchable = function(_) {
			return arguments.length ? (touchable = typeof _ === "function" ? _ : constant_default$1(!!_), zoom$1) : touchable;
		};
		zoom$1.extent = function(_) {
			return arguments.length ? (extent = typeof _ === "function" ? _ : constant_default$1([[+_[0][0], +_[0][1]], [+_[1][0], +_[1][1]]]), zoom$1) : extent;
		};
		zoom$1.scaleExtent = function(_) {
			return arguments.length ? (scaleExtent[0] = +_[0], scaleExtent[1] = +_[1], zoom$1) : [scaleExtent[0], scaleExtent[1]];
		};
		zoom$1.translateExtent = function(_) {
			return arguments.length ? (translateExtent[0][0] = +_[0][0], translateExtent[1][0] = +_[1][0], translateExtent[0][1] = +_[0][1], translateExtent[1][1] = +_[1][1], zoom$1) : [[translateExtent[0][0], translateExtent[0][1]], [translateExtent[1][0], translateExtent[1][1]]];
		};
		zoom$1.constrain = function(_) {
			return arguments.length ? (constrain = _, zoom$1) : constrain;
		};
		zoom$1.duration = function(_) {
			return arguments.length ? (duration = +_, zoom$1) : duration;
		};
		zoom$1.interpolate = function(_) {
			return arguments.length ? (interpolate = _, zoom$1) : interpolate;
		};
		zoom$1.on = function() {
			var value = listeners.on.apply(listeners, arguments);
			return value === listeners ? zoom$1 : value;
		};
		zoom$1.clickDistance = function(_) {
			return arguments.length ? (clickDistance2 = (_ = +_) * _, zoom$1) : Math.sqrt(clickDistance2);
		};
		zoom$1.tapDistance = function(_) {
			return arguments.length ? (tapDistance = +_, zoom$1) : tapDistance;
		};
		return zoom$1;
	}
	// src/lib/lifelines/evidence.ts
	var LABELS = [
		"proven",
		"supported",
		"traditional",
		"open"
	];
	var LABEL_NAMES = {
		proven: "Proven",
		supported: "Supported",
		traditional: "Traditional",
		open: "Open"
	};
	var PRESETS = [
		{
			key: "records",
			name: "Records only",
			kept: ["proven"]
		},
		{
			key: "supported",
			name: "Supported",
			kept: ["proven", "supported"]
		},
		{
			key: "tradition",
			name: "Include tradition",
			kept: [
				"proven",
				"supported",
				"traditional"
			]
		},
		{
			key: "everything",
			name: "Everything",
			kept: LABELS
		}
	];
	var DEFAULT_FILTER = {
		kept: ["proven", "supported"],
		allow: 0,
		links: []
	};
	var linkKey = (child, role) => `${child}.${role}`;
	var parentsOf = (p) => {
		const out = [];
		if (p.father) out.push(["f", p.father]);
		if (p.mother) out.push(["m", p.mother]);
		return out;
	};
	/** The fewest links outside the filter on any path from the root to each person it reaches. */
	function outside(root, people, f) {
		const byId = new Map(people.map((p) => [p.id, p]));
		const allowed = new Set(f.links);
		const best = /* @__PURE__ */ new Map();
		const queue = [[root, 0]];
		while (queue.length > 0) {
			const [id, cost] = queue.shift();
			if (best.has(id)) continue;
			best.set(id, cost);
			const p = byId.get(id);
			if (!p) continue;
			for (const [role, link] of parentsOf(p)) {
				if (best.has(link.id)) continue;
				if (f.kept.includes(link.label) || allowed.has(linkKey(id, role))) queue.unshift([link.id, cost]);
				else queue.push([link.id, cost + 1]);
			}
		}
		return best;
	}
	/** The people the filter shows. */
	function shownBy(root, people, f) {
		const counts = outside(root, people, f);
		return new Set([...counts].filter(([, n]) => f.allow === null || n <= f.allow).map(([id]) => id));
	}
	function cuts(people, shown) {
		const byId = new Map(people.map((p) => [p.id, p]));
		const out = [];
		for (const p of people) {
			if (!shown.has(p.id)) continue;
			for (const [role, link] of parentsOf(p)) {
				if (shown.has(link.id)) continue;
				const seen = /* @__PURE__ */ new Set();
				const stack = [link.id];
				while (stack.length > 0) {
					const id = stack.pop();
					if (seen.has(id) || shown.has(id)) continue;
					seen.add(id);
					const q = byId.get(id);
					if (q) for (const [, l] of parentsOf(q)) stack.push(l.id);
				}
				out.push({
					child: p.id,
					role,
					parent: link.id,
					label: link.label,
					beyond: seen.size
				});
			}
		}
		return out;
	}
	/** The labels the tree's links use, in their order of strength. */
	function labelsUsed(people) {
		const used = new Set(people.flatMap((p) => parentsOf(p).map(([, l]) => l.label)));
		return LABELS.filter((l) => used.has(l));
	}
	/** The tree with only the people the filter shows, and links to the others removed. */
	function filtered(data, shown) {
		const keep = (l) => l !== null && shown.has(l.id) ? l : null;
		return {
			...data,
			people: data.people.filter((p) => shown.has(p.id)).map((p) => ({
				...p,
				father: keep(p.father),
				mother: keep(p.mother)
			}))
		};
	}
	/** The filter as the address keeps it: `ev=ps&n=0&allow=I4.f,I9.m`. Defaults are left out. */
	function filterToHash(f) {
		const out = [];
		const kept = LABELS.filter((l) => f.kept.includes(l)).map((l) => l[0]).join("");
		if (kept !== "ps") out.push(`ev=${kept === "" ? "-" : kept}`);
		if (f.allow !== 0) out.push(`n=${f.allow === null ? "all" : f.allow}`);
		if (f.links.length > 0) out.push(`allow=${f.links.join(",")}`);
		return out;
	}
	function filterFromHash(h) {
		const ev = h.get("ev");
		const kept = ev === null ? DEFAULT_FILTER.kept : LABELS.filter((l) => ev.includes(l[0] ?? ""));
		const n = h.get("n");
		return {
			kept,
			allow: n === null ? 0 : n === "all" ? null : Math.min(3, Math.max(0, Math.round(Number(n)) || 0)),
			links: (h.get("allow") ?? "").split(",").filter((s) => /^[\w-]+\.[fm]$/.test(s))
		};
	}
	var sameFilter = (a, b) => LABELS.every((l) => a.kept.includes(l) === b.kept.includes(l)) && a.allow === b.allow && a.links.join() === b.links.join();
	// node_modules/d3-array/dist/d3-array.mjs
	function ascending(a, b) {
		return a == null || b == null ? NaN : a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
	}
	function descending(a, b) {
		return a == null || b == null ? NaN : b < a ? -1 : b > a ? 1 : b >= a ? 0 : NaN;
	}
	function bisector(f) {
		let compare1, compare2, delta;
		if (f.length !== 2) {
			compare1 = ascending;
			compare2 = (d, x) => ascending(f(d), x);
			delta = (d, x) => f(d) - x;
		} else {
			compare1 = f === ascending || f === descending ? f : zero;
			compare2 = f;
			delta = f;
		}
		function left(a, x, lo = 0, hi = a.length) {
			if (lo < hi) {
				if (compare1(x, x) !== 0) return hi;
				do {
					const mid = lo + hi >>> 1;
					if (compare2(a[mid], x) < 0) lo = mid + 1;
					else hi = mid;
				} while (lo < hi);
			}
			return lo;
		}
		function right(a, x, lo = 0, hi = a.length) {
			if (lo < hi) {
				if (compare1(x, x) !== 0) return hi;
				do {
					const mid = lo + hi >>> 1;
					if (compare2(a[mid], x) <= 0) lo = mid + 1;
					else hi = mid;
				} while (lo < hi);
			}
			return lo;
		}
		function center(a, x, lo = 0, hi = a.length) {
			const i = left(a, x, lo, hi - 1);
			return i > lo && delta(a[i - 1], x) > -delta(a[i], x) ? i - 1 : i;
		}
		return {
			left,
			center,
			right
		};
	}
	function zero() {
		return 0;
	}
	function number$1(x) {
		return x === null ? NaN : +x;
	}
	var ascendingBisect = bisector(ascending);
	var bisectRight = ascendingBisect.right;
	ascendingBisect.left;
	bisector(number$1).center;
	Array.prototype.slice;
	var e10 = Math.sqrt(50);
	var e5 = Math.sqrt(10);
	var e2 = Math.sqrt(2);
	function tickSpec(start, stop, count) {
		const step = (stop - start) / Math.max(0, count), power = Math.floor(Math.log10(step)), error = step / Math.pow(10, power), factor = error >= e10 ? 10 : error >= e5 ? 5 : error >= e2 ? 2 : 1;
		let i1, i2, inc;
		if (power < 0) {
			inc = Math.pow(10, -power) / factor;
			i1 = Math.round(start * inc);
			i2 = Math.round(stop * inc);
			if (i1 / inc < start) ++i1;
			if (i2 / inc > stop) --i2;
			inc = -inc;
		} else {
			inc = Math.pow(10, power) * factor;
			i1 = Math.round(start / inc);
			i2 = Math.round(stop / inc);
			if (i1 * inc < start) ++i1;
			if (i2 * inc > stop) --i2;
		}
		if (i2 < i1 && .5 <= count && count < 2) return tickSpec(start, stop, count * 2);
		return [
			i1,
			i2,
			inc
		];
	}
	function ticks(start, stop, count) {
		stop = +stop, start = +start, count = +count;
		if (!(count > 0)) return [];
		if (start === stop) return [start];
		const reverse = stop < start, [i1, i2, inc] = reverse ? tickSpec(stop, start, count) : tickSpec(start, stop, count);
		if (!(i2 >= i1)) return [];
		const n = i2 - i1 + 1, ticks = new Array(n);
		if (reverse) {
			if (inc < 0) for (let i = 0; i < n; ++i) ticks[i] = (i2 - i) / -inc;
			else for (let i = 0; i < n; ++i) ticks[i] = (i2 - i) * inc;
		} else if (inc < 0) for (let i = 0; i < n; ++i) ticks[i] = (i1 + i) / -inc;
		else for (let i = 0; i < n; ++i) ticks[i] = (i1 + i) * inc;
		return ticks;
	}
	function tickIncrement(start, stop, count) {
		stop = +stop, start = +start, count = +count;
		return tickSpec(start, stop, count)[2];
	}
	function tickStep(start, stop, count) {
		stop = +stop, start = +start, count = +count;
		const reverse = stop < start, inc = reverse ? tickIncrement(stop, start, count) : tickIncrement(start, stop, count);
		return (reverse ? -1 : 1) * (inc < 0 ? 1 / -inc : inc);
	}
	// node_modules/d3-scale/src/init.js
	function initRange(domain, range) {
		switch (arguments.length) {
			case 0: break;
			case 1:
				this.range(domain);
				break;
			default: this.range(range).domain(domain);
		}
		return this;
	}
	// node_modules/d3-scale/src/constant.js
	function constants(x) {
		return function() {
			return x;
		};
	}
	// node_modules/d3-scale/src/number.js
	function number(x) {
		return +x;
	}
	// node_modules/d3-scale/src/continuous.js
	var unit = [0, 1];
	function identity$1(x) {
		return x;
	}
	function normalize(a, b) {
		return (b -= a = +a) ? function(x) {
			return (x - a) / b;
		} : constants(isNaN(b) ? NaN : .5);
	}
	function clamper(a, b) {
		var t;
		if (a > b) t = a, a = b, b = t;
		return function(x) {
			return Math.max(a, Math.min(b, x));
		};
	}
	function bimap(domain, range, interpolate) {
		var d0 = domain[0], d1 = domain[1], r0 = range[0], r1 = range[1];
		if (d1 < d0) d0 = normalize(d1, d0), r0 = interpolate(r1, r0);
		else d0 = normalize(d0, d1), r0 = interpolate(r0, r1);
		return function(x) {
			return r0(d0(x));
		};
	}
	function polymap(domain, range, interpolate) {
		var j = Math.min(domain.length, range.length) - 1, d = new Array(j), r = new Array(j), i = -1;
		if (domain[j] < domain[0]) {
			domain = domain.slice().reverse();
			range = range.slice().reverse();
		}
		while (++i < j) {
			d[i] = normalize(domain[i], domain[i + 1]);
			r[i] = interpolate(range[i], range[i + 1]);
		}
		return function(x) {
			var i = bisectRight(domain, x, 1, j) - 1;
			return r[i](d[i](x));
		};
	}
	function copy(source, target) {
		return target.domain(source.domain()).range(source.range()).interpolate(source.interpolate()).clamp(source.clamp()).unknown(source.unknown());
	}
	function transformer() {
		var domain = unit, range = unit, interpolate = value, transform, untransform, unknown, clamp = identity$1, piecewise, output, input;
		function rescale() {
			var n = Math.min(domain.length, range.length);
			if (clamp !== identity$1) clamp = clamper(domain[0], domain[n - 1]);
			piecewise = n > 2 ? polymap : bimap;
			output = input = null;
			return scale;
		}
		function scale(x) {
			return x == null || isNaN(x = +x) ? unknown : (output || (output = piecewise(domain.map(transform), range, interpolate)))(transform(clamp(x)));
		}
		scale.invert = function(y) {
			return clamp(untransform((input || (input = piecewise(range, domain.map(transform), number$2)))(y)));
		};
		scale.domain = function(_) {
			return arguments.length ? (domain = Array.from(_, number), rescale()) : domain.slice();
		};
		scale.range = function(_) {
			return arguments.length ? (range = Array.from(_), rescale()) : range.slice();
		};
		scale.rangeRound = function(_) {
			return range = Array.from(_), interpolate = round, rescale();
		};
		scale.clamp = function(_) {
			return arguments.length ? (clamp = _ ? true : identity$1, rescale()) : clamp !== identity$1;
		};
		scale.interpolate = function(_) {
			return arguments.length ? (interpolate = _, rescale()) : interpolate;
		};
		scale.unknown = function(_) {
			return arguments.length ? (unknown = _, scale) : unknown;
		};
		return function(t, u) {
			transform = t, untransform = u;
			return rescale();
		};
	}
	function continuous() {
		return transformer()(identity$1, identity$1);
	}
	// node_modules/d3-format/dist/d3-format.mjs
	function formatDecimal(x) {
		return Math.abs(x = Math.round(x)) >= 1e21 ? x.toLocaleString("en").replace(/,/g, "") : x.toString(10);
	}
	function formatDecimalParts(x, p) {
		if (!isFinite(x) || x === 0) return null;
		var i = (x = p ? x.toExponential(p - 1) : x.toExponential()).indexOf("e"), coefficient = x.slice(0, i);
		return [coefficient.length > 1 ? coefficient[0] + coefficient.slice(2) : coefficient, +x.slice(i + 1)];
	}
	function exponent(x) {
		return x = formatDecimalParts(Math.abs(x)), x ? x[1] : NaN;
	}
	function formatGroup(grouping, thousands) {
		return function(value, width) {
			var i = value.length, t = [], j = 0, g = grouping[0], length = 0;
			while (i > 0 && g > 0) {
				if (length + g + 1 > width) g = Math.max(1, width - length);
				t.push(value.substring(i -= g, i + g));
				if ((length += g + 1) > width) break;
				g = grouping[j = (j + 1) % grouping.length];
			}
			return t.reverse().join(thousands);
		};
	}
	function formatNumerals(numerals) {
		return function(value) {
			return value.replace(/[0-9]/g, function(i) {
				return numerals[+i];
			});
		};
	}
	var re = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i;
	function formatSpecifier(specifier) {
		if (!(match = re.exec(specifier))) throw new Error("invalid format: " + specifier);
		var match;
		return new FormatSpecifier({
			fill: match[1],
			align: match[2],
			sign: match[3],
			symbol: match[4],
			zero: match[5],
			width: match[6],
			comma: match[7],
			precision: match[8] && match[8].slice(1),
			trim: match[9],
			type: match[10]
		});
	}
	formatSpecifier.prototype = FormatSpecifier.prototype;
	function FormatSpecifier(specifier) {
		this.fill = specifier.fill === void 0 ? " " : specifier.fill + "";
		this.align = specifier.align === void 0 ? ">" : specifier.align + "";
		this.sign = specifier.sign === void 0 ? "-" : specifier.sign + "";
		this.symbol = specifier.symbol === void 0 ? "" : specifier.symbol + "";
		this.zero = !!specifier.zero;
		this.width = specifier.width === void 0 ? void 0 : +specifier.width;
		this.comma = !!specifier.comma;
		this.precision = specifier.precision === void 0 ? void 0 : +specifier.precision;
		this.trim = !!specifier.trim;
		this.type = specifier.type === void 0 ? "" : specifier.type + "";
	}
	FormatSpecifier.prototype.toString = function() {
		return this.fill + this.align + this.sign + this.symbol + (this.zero ? "0" : "") + (this.width === void 0 ? "" : Math.max(1, this.width | 0)) + (this.comma ? "," : "") + (this.precision === void 0 ? "" : "." + Math.max(0, this.precision | 0)) + (this.trim ? "~" : "") + this.type;
	};
	function formatTrim(s) {
		out: for (var n = s.length, i = 1, i0 = -1, i1; i < n; ++i) switch (s[i]) {
			case ".":
				i0 = i1 = i;
				break;
			case "0":
				if (i0 === 0) i0 = i;
				i1 = i;
				break;
			default:
				if (!+s[i]) break out;
				if (i0 > 0) i0 = 0;
		}
		return i0 > 0 ? s.slice(0, i0) + s.slice(i1 + 1) : s;
	}
	var prefixExponent;
	function formatPrefixAuto(x, p) {
		var d = formatDecimalParts(x, p);
		if (!d) return prefixExponent = void 0, x.toPrecision(p);
		var coefficient = d[0], exponent = d[1], i = exponent - (prefixExponent = Math.max(-8, Math.min(8, Math.floor(exponent / 3))) * 3) + 1, n = coefficient.length;
		return i === n ? coefficient : i > n ? coefficient + new Array(i - n + 1).join("0") : i > 0 ? coefficient.slice(0, i) + "." + coefficient.slice(i) : "0." + new Array(1 - i).join("0") + formatDecimalParts(x, Math.max(0, p + i - 1))[0];
	}
	function formatRounded(x, p) {
		var d = formatDecimalParts(x, p);
		if (!d) return x + "";
		var coefficient = d[0], exponent = d[1];
		return exponent < 0 ? "0." + new Array(-exponent).join("0") + coefficient : coefficient.length > exponent + 1 ? coefficient.slice(0, exponent + 1) + "." + coefficient.slice(exponent + 1) : coefficient + new Array(exponent - coefficient.length + 2).join("0");
	}
	var formatTypes = {
		"%": (x, p) => (x * 100).toFixed(p),
		"b": (x) => Math.round(x).toString(2),
		"c": (x) => x + "",
		"d": formatDecimal,
		"e": (x, p) => x.toExponential(p),
		"f": (x, p) => x.toFixed(p),
		"g": (x, p) => x.toPrecision(p),
		"o": (x) => Math.round(x).toString(8),
		"p": (x, p) => formatRounded(x * 100, p),
		"r": formatRounded,
		"s": formatPrefixAuto,
		"X": (x) => Math.round(x).toString(16).toUpperCase(),
		"x": (x) => Math.round(x).toString(16)
	};
	function identity(x) {
		return x;
	}
	var map = Array.prototype.map;
	var prefixes = [
		"y",
		"z",
		"a",
		"f",
		"p",
		"n",
		"µ",
		"m",
		"",
		"k",
		"M",
		"G",
		"T",
		"P",
		"E",
		"Z",
		"Y"
	];
	function formatLocale(locale) {
		var group = locale.grouping === void 0 || locale.thousands === void 0 ? identity : formatGroup(map.call(locale.grouping, Number), locale.thousands + ""), currencyPrefix = locale.currency === void 0 ? "" : locale.currency[0] + "", currencySuffix = locale.currency === void 0 ? "" : locale.currency[1] + "", decimal = locale.decimal === void 0 ? "." : locale.decimal + "", numerals = locale.numerals === void 0 ? identity : formatNumerals(map.call(locale.numerals, String)), percent = locale.percent === void 0 ? "%" : locale.percent + "", minus = locale.minus === void 0 ? "−" : locale.minus + "", nan = locale.nan === void 0 ? "NaN" : locale.nan + "";
		function newFormat(specifier, options) {
			specifier = formatSpecifier(specifier);
			var fill = specifier.fill, align = specifier.align, sign = specifier.sign, symbol = specifier.symbol, zero = specifier.zero, width = specifier.width, comma = specifier.comma, precision = specifier.precision, trim = specifier.trim, type = specifier.type;
			if (type === "n") comma = true, type = "g";
			else if (!formatTypes[type]) precision === void 0 && (precision = 12), trim = true, type = "g";
			if (zero || fill === "0" && align === "=") zero = true, fill = "0", align = "=";
			var prefix = (options && options.prefix !== void 0 ? options.prefix : "") + (symbol === "$" ? currencyPrefix : symbol === "#" && /[boxX]/.test(type) ? "0" + type.toLowerCase() : ""), suffix = (symbol === "$" ? currencySuffix : /[%p]/.test(type) ? percent : "") + (options && options.suffix !== void 0 ? options.suffix : "");
			var formatType = formatTypes[type], maybeSuffix = /[defgprs%]/.test(type);
			precision = precision === void 0 ? 6 : /[gprs]/.test(type) ? Math.max(1, Math.min(21, precision)) : Math.max(0, Math.min(20, precision));
			function format(value) {
				var valuePrefix = prefix, valueSuffix = suffix, i, n, c;
				if (type === "c") {
					valueSuffix = formatType(value) + valueSuffix;
					value = "";
				} else {
					value = +value;
					var valueNegative = value < 0 || 1 / value < 0;
					value = isNaN(value) ? nan : formatType(Math.abs(value), precision);
					if (trim) value = formatTrim(value);
					if (valueNegative && +value === 0 && sign !== "+") valueNegative = false;
					valuePrefix = (valueNegative ? sign === "(" ? sign : minus : sign === "-" || sign === "(" ? "" : sign) + valuePrefix;
					valueSuffix = (type === "s" && !isNaN(value) && prefixExponent !== void 0 ? prefixes[8 + prefixExponent / 3] : "") + valueSuffix + (valueNegative && sign === "(" ? ")" : "");
					if (maybeSuffix) {
						i = -1, n = value.length;
						while (++i < n) if (c = value.charCodeAt(i), 48 > c || c > 57) {
							valueSuffix = (c === 46 ? decimal + value.slice(i + 1) : value.slice(i)) + valueSuffix;
							value = value.slice(0, i);
							break;
						}
					}
				}
				if (comma && !zero) value = group(value, 1e400);
				var length = valuePrefix.length + value.length + valueSuffix.length, padding = length < width ? new Array(width - length + 1).join(fill) : "";
				if (comma && zero) value = group(padding + value, padding.length ? width - valueSuffix.length : 1e400), padding = "";
				switch (align) {
					case "<":
						value = valuePrefix + value + valueSuffix + padding;
						break;
					case "=":
						value = valuePrefix + padding + value + valueSuffix;
						break;
					case "^":
						value = padding.slice(0, length = padding.length >> 1) + valuePrefix + value + valueSuffix + padding.slice(length);
						break;
					default: value = padding + valuePrefix + value + valueSuffix;
				}
				return numerals(value);
			}
			format.toString = function() {
				return specifier + "";
			};
			return format;
		}
		function formatPrefix(specifier, value) {
			var e = Math.max(-8, Math.min(8, Math.floor(exponent(value) / 3))) * 3, k = Math.pow(10, -e), f = newFormat((specifier = formatSpecifier(specifier), specifier.type = "f", specifier), { suffix: prefixes[8 + e / 3] });
			return function(value) {
				return f(k * value);
			};
		}
		return {
			format: newFormat,
			formatPrefix
		};
	}
	var locale;
	var format;
	var formatPrefix;
	defaultLocale({
		thousands: ",",
		grouping: [3],
		currency: ["$", ""]
	});
	function defaultLocale(definition) {
		locale = formatLocale(definition);
		format = locale.format;
		formatPrefix = locale.formatPrefix;
		return locale;
	}
	function precisionFixed(step) {
		return Math.max(0, -exponent(Math.abs(step)));
	}
	function precisionPrefix(step, value) {
		return Math.max(0, Math.max(-8, Math.min(8, Math.floor(exponent(value) / 3))) * 3 - exponent(Math.abs(step)));
	}
	function precisionRound(step, max) {
		step = Math.abs(step), max = Math.abs(max) - step;
		return Math.max(0, exponent(max) - exponent(step)) + 1;
	}
	// node_modules/d3-scale/src/tickFormat.js
	function tickFormat(start, stop, count, specifier) {
		var step = tickStep(start, stop, count), precision;
		specifier = formatSpecifier(specifier == null ? ",f" : specifier);
		switch (specifier.type) {
			case "s":
				var value = Math.max(Math.abs(start), Math.abs(stop));
				if (specifier.precision == null && !isNaN(precision = precisionPrefix(step, value))) specifier.precision = precision;
				return formatPrefix(specifier, value);
			case "":
			case "e":
			case "g":
			case "p":
			case "r":
				if (specifier.precision == null && !isNaN(precision = precisionRound(step, Math.max(Math.abs(start), Math.abs(stop))))) specifier.precision = precision - (specifier.type === "e");
				break;
			case "f":
			case "%": if (specifier.precision == null && !isNaN(precision = precisionFixed(step))) specifier.precision = precision - (specifier.type === "%") * 2;
		}
		return format(specifier);
	}
	// node_modules/d3-scale/src/linear.js
	function linearish(scale) {
		var domain = scale.domain;
		scale.ticks = function(count) {
			var d = domain();
			return ticks(d[0], d[d.length - 1], count == null ? 10 : count);
		};
		scale.tickFormat = function(count, specifier) {
			var d = domain();
			return tickFormat(d[0], d[d.length - 1], count == null ? 10 : count, specifier);
		};
		scale.nice = function(count) {
			if (count == null) count = 10;
			var d = domain();
			var i0 = 0;
			var i1 = d.length - 1;
			var start = d[i0];
			var stop = d[i1];
			var prestep;
			var step;
			var maxIter = 10;
			if (stop < start) {
				step = start, start = stop, stop = step;
				step = i0, i0 = i1, i1 = step;
			}
			while (maxIter-- > 0) {
				step = tickIncrement(start, stop, count);
				if (step === prestep) {
					d[i0] = start;
					d[i1] = stop;
					return domain(d);
				} else if (step > 0) {
					start = Math.floor(start / step) * step;
					stop = Math.ceil(stop / step) * step;
				} else if (step < 0) {
					start = Math.ceil(start * step) / step;
					stop = Math.floor(stop * step) / step;
				} else break;
				prestep = step;
			}
			return scale;
		};
		return scale;
	}
	function linear() {
		var scale = continuous();
		scale.copy = function() {
			return copy(scale, linear());
		};
		initRange.apply(scale, arguments);
		return linearish(scale);
	}
	// node_modules/d3-shape/src/constant.js
	function constant_default(x) {
		return function constant() {
			return x;
		};
	}
	// node_modules/d3-path/dist/d3-path.mjs
	var pi = Math.PI;
	var tau = 2 * pi;
	var epsilon = 1e-6;
	var tauEpsilon = tau - epsilon;
	function append(strings) {
		this._ += strings[0];
		for (let i = 1, n = strings.length; i < n; ++i) this._ += arguments[i] + strings[i];
	}
	function appendRound(digits) {
		let d = Math.floor(digits);
		if (!(d >= 0)) throw new Error(`invalid digits: ${digits}`);
		if (d > 15) return append;
		const k = 10 ** d;
		return function(strings) {
			this._ += strings[0];
			for (let i = 1, n = strings.length; i < n; ++i) this._ += Math.round(arguments[i] * k) / k + strings[i];
		};
	}
	function equal(x0, y0, x1, y1) {
		return x0 === x1 && y0 === y1;
	}
	function equalRound(digits) {
		const d = Math.floor(digits);
		if (!(d <= 15)) return equal;
		const k = 10 ** d;
		const r = function(value) {
			return Math.round(value * k);
		};
		return function(x0, y0, x1, y1) {
			return r(x0) === r(x1) && r(y0) === r(y1);
		};
	}
	var Path = class {
		constructor(digits) {
			this._x0 = this._y0 = this._x1 = this._y1 = null;
			this._ = "";
			this._append = digits == null ? append : appendRound(digits);
			this._equal = digits == null ? equal : equalRound(digits);
		}
		moveTo(x, y) {
			this._append`M${this._x0 = this._x1 = +x},${this._y0 = this._y1 = +y}`;
		}
		closePath() {
			if (this._x1 !== null) {
				this._x1 = this._x0, this._y1 = this._y0;
				this._append`Z`;
			}
		}
		lineTo(x, y) {
			this._append`L${this._x1 = +x},${this._y1 = +y}`;
		}
		quadraticCurveTo(x1, y1, x, y) {
			this._append`Q${+x1},${+y1},${this._x1 = +x},${this._y1 = +y}`;
		}
		bezierCurveTo(x1, y1, x2, y2, x, y) {
			this._append`C${+x1},${+y1},${+x2},${+y2},${this._x1 = +x},${this._y1 = +y}`;
		}
		arcTo(x1, y1, x2, y2, r) {
			x1 = +x1, y1 = +y1, x2 = +x2, y2 = +y2, r = +r;
			if (r < 0) throw new Error(`negative radius: ${r}`);
			let x0 = this._x1, y0 = this._y1, x21 = x2 - x1, y21 = y2 - y1, x01 = x0 - x1, y01 = y0 - y1, l01_2 = x01 * x01 + y01 * y01;
			if (this._x1 === null) this._append`M${this._x1 = x1},${this._y1 = y1}`;
			else if (!(l01_2 > epsilon));
			else if (!(Math.abs(y01 * x21 - y21 * x01) > epsilon) || !r) this._append`L${this._x1 = x1},${this._y1 = y1}`;
			else {
				let x20 = x2 - x0, y20 = y2 - y0, l21_2 = x21 * x21 + y21 * y21, l20_2 = x20 * x20 + y20 * y20, l21 = Math.sqrt(l21_2), l01 = Math.sqrt(l01_2), l = r * Math.tan((pi - Math.acos((l21_2 + l01_2 - l20_2) / (2 * l21 * l01))) / 2), t01 = l / l01, t21 = l / l21;
				if (Math.abs(t01 - 1) > epsilon) this._append`L${x1 + t01 * x01},${y1 + t01 * y01}`;
				this._append`A${r},${r},0,0,${+(y01 * x20 > x01 * y20)},${this._x1 = x1 + t21 * x21},${this._y1 = y1 + t21 * y21}`;
			}
		}
		arc(x, y, r, a0, a1, ccw) {
			x = +x, y = +y, r = +r, ccw = !!ccw;
			if (r < 0) throw new Error(`negative radius: ${r}`);
			let dx = r * Math.cos(a0), dy = r * Math.sin(a0), x0 = x + dx, y0 = y + dy, cw = 1 ^ ccw, da = ccw ? a0 - a1 : a1 - a0;
			if (this._x1 === null) this._append`M${x0},${y0}`;
			else if (Math.abs(this._x1 - x0) > epsilon || Math.abs(this._y1 - y0) > epsilon) this._append`L${x0},${y0}`;
			if (!r) return;
			if (da < 0) da = da % tau + tau;
			if (da > tauEpsilon) this._append`A${r},${r},0,1,${cw},${x - dx},${y - dy}A${r},${r},0,1,${cw},${this._x1 = x0},${this._y1 = y0}`;
			else if (da > epsilon) {
				const x1 = x + r * Math.cos(a1);
				const y1 = y + r * Math.sin(a1);
				if (da >= pi && this._equal(x0, y0, x1, y1)) {
					da /= 2;
					let a00 = a0 + da;
					this._append`A${r},${r},0,${+(da >= pi)},${cw},${x + r * Math.cos(a00)},${y + r * Math.sin(a00)}`;
				}
				this._append`A${r},${r},0,${+(da >= pi)},${cw},${this._x1 = x1},${this._y1 = y1}`;
			}
		}
		rect(x, y, w, h) {
			this._append`M${this._x0 = this._x1 = +x},${this._y0 = this._y1 = +y}h${w = +w}v${+h}h${-w}Z`;
		}
		toString() {
			return this._;
		}
	};
	function path() {
		return new Path();
	}
	path.prototype = Path.prototype;
	// node_modules/d3-shape/src/path.js
	function withPath(shape) {
		let digits = 3;
		shape.digits = function(_) {
			if (!arguments.length) return digits;
			if (_ == null) digits = null;
			else {
				const d = Math.floor(_);
				if (!(d >= 0)) throw new RangeError(`invalid digits: ${_}`);
				digits = d;
			}
			return shape;
		};
		return () => new Path(digits);
	}
	// node_modules/d3-shape/src/array.js
	var slice = Array.prototype.slice;
	// node_modules/d3-shape/src/point.js
	function x(p) {
		return p[0];
	}
	function y(p) {
		return p[1];
	}
	// node_modules/d3-shape/src/curve/bump.js
	var Bump = class {
		constructor(context, x) {
			this._context = context;
			this._x = x;
		}
		areaStart() {
			this._line = 0;
		}
		areaEnd() {
			this._line = NaN;
		}
		lineStart() {
			this._point = 0;
		}
		lineEnd() {
			if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
			this._line = 1 - this._line;
		}
		point(x, y) {
			x = +x, y = +y;
			switch (this._point) {
				case 0:
					this._point = 1;
					if (this._line) this._context.lineTo(x, y);
					else this._context.moveTo(x, y);
					break;
				case 1: this._point = 2;
				default: if (this._x) this._context.bezierCurveTo(this._x0 = (this._x0 + x) / 2, this._y0, this._x0, y, x, y);
				else this._context.bezierCurveTo(this._x0, this._y0 = (this._y0 + y) / 2, x, this._y0, x, y);
			}
			this._x0 = x, this._y0 = y;
		}
	};
	function bumpX(context) {
		return new Bump(context, true);
	}
	// node_modules/d3-shape/src/link.js
	function linkSource(d) {
		return d.source;
	}
	function linkTarget(d) {
		return d.target;
	}
	function link(curve) {
		let source = linkSource, target = linkTarget, x$1 = x, y$1 = y, context = null, output = null, path = withPath(link);
		function link() {
			let buffer;
			const argv = slice.call(arguments);
			const s = source.apply(this, argv);
			const t = target.apply(this, argv);
			if (context == null) output = curve(buffer = path());
			output.lineStart();
			argv[0] = s, output.point(+x$1.apply(this, argv), +y$1.apply(this, argv));
			argv[0] = t, output.point(+x$1.apply(this, argv), +y$1.apply(this, argv));
			output.lineEnd();
			if (buffer) return output = null, buffer + "" || null;
		}
		link.source = function(_) {
			return arguments.length ? (source = _, link) : source;
		};
		link.target = function(_) {
			return arguments.length ? (target = _, link) : target;
		};
		link.x = function(_) {
			return arguments.length ? (x$1 = typeof _ === "function" ? _ : constant_default(+_), link) : x$1;
		};
		link.y = function(_) {
			return arguments.length ? (y$1 = typeof _ === "function" ? _ : constant_default(+_), link) : y$1;
		};
		link.context = function(_) {
			return arguments.length ? (_ == null ? context = output = null : output = curve(context = _), link) : context;
		};
		return link;
	}
	function linkHorizontal() {
		return link(bumpX);
	}
	// src/lib/lifelines/layout.ts
	/** Ages used to estimate a missing birth from a child's, and a missing death from a birth. */
	var FATHER_AGE = 32;
	var MOTHER_AGE = 28;
	var LIFESPAN = 62;
	var NOT_PLACED = "Not placed";
	function country(person) {
		for (const e of [person.born, person.died]) {
			const c = e?.place?.country;
			if (c !== void 0 && c !== NOT_PLACED) return c;
		}
	}
	/**
	* The layout of the root and the ancestors with at most `maxGeneration` generations back
	* (all when undefined).
	*/
	function layout(data, maxGeneration) {
		const all = new Map(data.people.map((p) => [p.id, p]));
		const within = (id) => {
			if (id === void 0) return void 0;
			const p = all.get(id);
			return p !== void 0 && (maxGeneration === void 0 || p.generation <= maxGeneration) ? p : void 0;
		};
		const root = all.get(data.root);
		if (root === void 0) return {
			people: [],
			byId: /* @__PURE__ */ new Map(),
			links: [],
			columns: 0,
			top: data.year,
			bottom: data.year - 100
		};
		const order = [];
		const columnOf = /* @__PURE__ */ new Map();
		const rangeOf = /* @__PURE__ */ new Map();
		const again = [];
		const childOf = /* @__PURE__ */ new Map();
		let next = 0;
		const walk = (p) => {
			columnOf.set(p.id, NaN);
			const placedParents = [];
			const ranges = [];
			let side = 0;
			for (const [link, sign] of [[p.father, -1], [p.mother, 1]]) {
				const parent = within(link?.id);
				if (parent === void 0 || link === null) continue;
				childOf.set(parent.id, [...childOf.get(parent.id) ?? [], p.id]);
				if (columnOf.has(parent.id)) {
					again.push({
						child: p.id,
						parent: parent.id,
						label: link.label
					});
					continue;
				}
				placedParents.push(walk(parent));
				const r = rangeOf.get(parent.id);
				if (r !== void 0) ranges.push(r);
				side += sign;
			}
			const column = placedParents.length === 0 ? next++ : placedParents.length === 2 ? ((placedParents[0] ?? 0) + (placedParents[1] ?? 0)) / 2 : (placedParents[0] ?? 0) - side * .5;
			columnOf.set(p.id, column);
			rangeOf.set(p.id, ranges.length ? [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))] : [column, column]);
			order.push(p);
			return column;
		};
		walk(root);
		const spans = /* @__PURE__ */ new Map();
		const byGeneration = [...order].sort((a, b) => a.generation - b.generation);
		for (const p of byGeneration) {
			const born = p.born === null ? void 0 : Math.round((p.born.low + p.born.high) / 2);
			const died = p.died === null ? void 0 : Math.round((p.died.low + p.died.high) / 2);
			const kids = (childOf.get(p.id) ?? []).map((c) => spans.get(c)).filter((s) => s !== void 0);
			const firstChild = kids.length ? Math.min(...kids.map((s) => s.from)) : void 0;
			const lastChild = kids.length ? Math.max(...kids.map((s) => s.from)) : void 0;
			let from = born;
			if (from === void 0 && firstChild !== void 0) from = firstChild - (p.sex === "F" ? MOTHER_AGE : FATHER_AGE);
			if (from === void 0 && died !== void 0) from = died - LIFESPAN;
			if (from === void 0) from = data.year - 30;
			let to = died;
			if (to === void 0) to = p.living ? data.year : Math.min(data.year, Math.max(from + LIFESPAN, (lastChild ?? from) + 1));
			spans.set(p.id, {
				from,
				to: Math.max(to, from + 1),
				fromKnown: p.born !== null && p.born.high - p.born.low <= 1,
				toKnown: p.living || p.died !== null && p.died.high - p.died.low <= 1
			});
		}
		const homes = /* @__PURE__ */ new Map();
		for (const p of byGeneration) {
			const kid = (childOf.get(p.id) ?? [])[0];
			const first = country(p) ?? (kid === void 0 ? void 0 : homes.get(kid)?.first) ?? NOT_PLACED;
			const bornIn = p.born?.place?.country;
			const diedIn = p.died?.place?.country;
			const voyage = p.moments.find((m) => m.kind === "voyage");
			let h = { first: bornIn !== void 0 && bornIn !== NOT_PLACED ? bornIn : first };
			if (voyage !== void 0) {
				const arrived = p.moments.find((m) => m.kind === "voyage" && m.title === "Arrived")?.place?.country;
				const later = arrived !== void 0 && arrived !== NOT_PLACED ? arrived : diedIn;
				if (later !== void 0 && later !== NOT_PLACED && later !== h.first) h = {
					...h,
					later: {
						year: voyage.year,
						country: later,
						voyage
					}
				};
				else if (later === void 0 && h.first !== "United States") h = {
					...h,
					later: {
						year: voyage.year,
						country: "United States",
						voyage
					}
				};
			}
			homes.set(p.id, h);
		}
		for (const p of [...byGeneration].reverse()) {
			const h = homes.get(p.id);
			if (h === void 0 || h.first !== NOT_PLACED) continue;
			for (const link of [p.father, p.mother]) {
				const ph = link === null ? void 0 : homes.get(link.id);
				const c = ph?.later?.country ?? ph?.first;
				if (c !== void 0 && c !== NOT_PLACED) {
					homes.set(p.id, { first: c });
					break;
				}
			}
		}
		const placed = [];
		for (const p of order) {
			const span = spans.get(p.id);
			const column = columnOf.get(p.id);
			if (span === void 0 || column === void 0) continue;
			placed.push({
				person: p,
				column,
				range: rangeOf.get(p.id) ?? [column, column],
				span,
				homes: homes.get(p.id) ?? { first: NOT_PLACED }
			});
		}
		spread(placed);
		const byId = new Map(placed.map((p) => [p.person.id, p]));
		const rangeFor = (p, seenIds) => {
			seenIds.add(p.person.id);
			let lo = p.column;
			let hi = p.column;
			for (const link of [p.person.father, p.person.mother]) {
				const q = link === null ? void 0 : byId.get(link.id);
				if (q === void 0 || seenIds.has(q.person.id)) continue;
				const [a, b] = rangeFor(q, seenIds);
				lo = Math.min(lo, a);
				hi = Math.max(hi, b);
			}
			return [lo, hi];
		};
		for (const p of placed) p.range = rangeFor(p, /* @__PURE__ */ new Set());
		const links = [];
		for (const child of placed) for (const link of [child.person.father, child.person.mother]) {
			const parent = link === null ? void 0 : byId.get(link.id);
			if (link === null || parent === void 0) continue;
			links.push({
				child,
				parent,
				label: link.label,
				again: again.some((a) => a.child === child.person.id && a.parent === link.id)
			});
		}
		const bottom = Math.min(...placed.map((p) => p.span.from));
		return {
			people: placed,
			byId,
			links,
			columns: Math.ceil(Math.max(0, ...placed.map((p) => p.column)) + 1),
			top: data.year,
			bottom: Math.floor((bottom - 10) / 50) * 50
		};
	}
	/** Years two bars in neighbouring columns must keep apart before they may share a column. */
	var CLEAR = 3;
	/**
	* Moves bars right, left to right, until any two that share years are at least a column apart,
	* so names beside the bars do not run into the next bar.
	*/
	function spread(placed) {
		const sorted = [...placed].sort((a, b) => a.column - b.column);
		const done = [];
		for (const p of sorted) {
			let column = p.column;
			for (const q of done) if (q.column > column - 1 && p.span.from - CLEAR < q.span.to && q.span.from - CLEAR < p.span.to) column = Math.max(column, q.column + 1);
			p.column = column;
			done.push(p);
		}
	}
	// src/lib/lifelines/lines.ts
	/** The last word of a name, without bracketed variants. */
	function surname(name) {
		const words = name.replace(/\(.*?\)/g, "").replace(/\|.*?\|/g, "").trim().split(/\s+/);
		return words[words.length - 1] ?? name;
	}
	/** A surname folded for comparison: case, accents and doubled letters set aside. */
	function fold(s) {
		return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/(.)\1/g, "$1");
	}
	/** The lines with at least `minGenerations` generations or `minPeople` people. `cx` gives a
	* person's column centre in drawing units. */
	function familyLines(lay, cx, column, minGenerations = 3, minPeople = 8) {
		const parent = /* @__PURE__ */ new Map();
		const find = (id) => {
			let r = id;
			while (parent.has(r)) r = parent.get(r) ?? r;
			return r;
		};
		for (const p of lay.people) {
			const f = p.person.father;
			if (f === null) continue;
			const father = lay.byId.get(f.id);
			if (father === void 0 || father === p) continue;
			if (fold(surname(father.person.name)) !== fold(surname(p.person.name))) continue;
			const a = find(p.person.id);
			const b = find(father.person.id);
			if (a !== b) parent.set(b, a);
		}
		const groups = /* @__PURE__ */ new Map();
		for (const p of lay.people) {
			if (p.person.living && p.person.born === null) continue;
			const root = find(p.person.id);
			const g = groups.get(root) ?? [];
			g.push(p);
			groups.set(root, g);
		}
		const out = [];
		for (const [root, members] of groups) {
			const gens = new Set(members.map((m) => m.person.generation));
			if (gens.size < minGenerations && members.length < minPeople) continue;
			members.sort((a, b) => a.person.generation - b.person.generation);
			const first = members[0];
			if (first === void 0) continue;
			const xs = members.map(cx);
			out.push({
				key: `l${out.length}`,
				surname: surname(lay.byId.get(root)?.person.name ?? first.person.name),
				people: members.map((m) => m.person.id),
				x0: Math.min(...xs) - column / 2,
				x1: Math.max(...xs) + column / 2,
				from: Math.min(...members.map((m) => m.span.from)),
				to: Math.max(...members.map((m) => m.span.to)),
				generations: gens.size
			});
		}
		return out.sort((a, b) => a.x0 - b.x0);
	}
	// src/lib/lifelines/svg.ts
	var esc = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;");
	var n = (v) => (Math.round(v * 10) / 10).toString();
	/** About how wide a run of text is, for fitting and collisions. */
	var textWidth = (t, size) => t.length * size * .52;
	/** The countries in a fixed order (most people first), so the page and posters agree. */
	function countryOrder(data) {
		const count = /* @__PURE__ */ new Map();
		for (const p of data.people) {
			const c = p.born?.place?.country ?? p.died?.place?.country;
			if (c !== void 0 && c !== "Not placed") count.set(c, (count.get(c) ?? 0) + 1);
		}
		return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
	}
	function yearText(e) {
		if (e === null) return "?";
		return e.low === e.high ? `${e.low}` : `c. ${Math.round((e.low + e.high) / 2)}`;
	}
	function years(p) {
		if (p.person.living) return p.person.born === null ? "" : `born ${p.person.born.low}`;
		if (p.person.born === null && p.person.died === null) return "";
		return `${yearText(p.person.born)}–${p.person.died === null ? "" : yearText(p.person.died)}`;
	}
	/** The country a person was living in during `year`. */
	function countryAt(p, year) {
		const later = p.homes.later;
		return later !== void 0 && year >= later.year ? later.country : p.homes.first;
	}
	/** Where an era or event reached this person, or null: alive then, and in one of its places.
	* A country counts for the whole life; a town or county counts when the records place them
	* there near those years (a residence or census within ten years, a birth up to fifteen years
	* before, a death up to twenty-five years after). */
	function reached(era, p) {
		if (p.person.living && p.person.born === null) return null;
		if (p.span.to < era.from || p.span.from > era.to) return null;
		const home = countryAt(p, era.from);
		if (era.places.length === 0) return home;
		const near = [{
			text: countryAt(p, era.from),
			label: countryAt(p, era.from)
		}, {
			text: countryAt(p, era.to),
			label: countryAt(p, era.to)
		}];
		const town = (text) => {
			const parts = text.split(",").map((x) => x.trim()).filter((x) => x !== "");
			return parts.find((x) => !/\d/.test(x)) ?? parts[parts.length - 1] ?? text;
		};
		for (const h of p.person.homes) if (h.year >= era.from - 10 && h.year <= era.to + 10) near.push({
			text: `${h.place.text}, ${h.place.region ?? ""}`,
			label: town(h.place.text)
		});
		const born = p.person.born;
		if (born?.place && born.low >= era.from - 15 && born.low <= era.to) near.push({
			text: `${born.place.text}, ${born.place.region ?? ""}`,
			label: town(born.place.text)
		});
		const died = p.person.died;
		if (died?.place && died.low >= era.from && died.low <= era.to + 25) near.push({
			text: `${died.place.text}, ${died.place.region ?? ""}`,
			label: town(died.place.text)
		});
		for (const want of era.places) {
			const w = want.toLowerCase();
			const hit = near.find((t) => t.text.toLowerCase() === w || t.text.toLowerCase().includes(w));
			if (hit !== void 0) return hit.label;
		}
		return null;
	}
	function stack(items, top) {
		let next = top;
		return items.sort((a, b) => a.y - b.y).map((c) => {
			const y = Math.max(c.y - c.height / 2, next);
			next = y + c.height + 6;
			return c.draw(y);
		}).join("\n");
	}
	function image(pic, x, y, w, h, cls) {
		return `<a href="${esc(pic.link)}" class="${cls}"><image href="${esc(pic.file)}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid slice"><title>${esc(`${pic.title !== "" ? `${pic.title}. ` : ""}${pic.credit}`)}</title></image><rect class="frame" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"/></a>`;
	}
	/** The colour key: each country slot the chart uses, by name. */
	function legendOf(data, lay) {
		const countries = countryOrder(data);
		const slot = (c) => {
			const i = countries.indexOf(c);
			return i < 0 || i >= 7 ? 7 : i;
		};
		return [...new Set(lay.people.flatMap((p) => [slot(p.homes.first), ...p.homes.later === void 0 ? [] : [slot(p.homes.later.country)]]))].sort((a, b) => a - b).map((i) => ({
			slot: i,
			label: i === 7 ? "Other or not placed" : countries[i] ?? ""
		}));
	}
	/** A crop box in image pixels at 3:4, around the head: the stored crop, else the picture's top. */
	function portraitBox(p) {
		const aspect = .75;
		let { x, y, w, h } = p.crop === null ? {
			x: 0,
			y: 0,
			w: p.width,
			h: p.height
		} : {
			x: p.crop.x / 1e3 * p.width,
			y: p.crop.y / 1e3 * p.height,
			w: p.crop.w / 1e3 * p.width,
			h: p.crop.h / 1e3 * p.height
		};
		const cxm = x + w / 2;
		const cym = p.crop === null ? y : y + h / 2;
		if (w / h > aspect) h = w / aspect;
		else w = h * aspect;
		if (w > p.width) {
			w = p.width;
			h = w / aspect;
		}
		if (h > p.height) {
			h = p.height;
			w = h * aspect;
		}
		x = Math.min(Math.max(cxm - w / 2, 0), p.width - w);
		y = p.crop === null ? 0 : Math.min(Math.max(cym - h / 2, 0), p.height - h);
		return {
			x,
			y,
			w,
			h
		};
	}
	/** The chart. `attrs` goes on the root `<svg>` element. */
	function draw(data, style, attrs = "") {
		const lay = layout(data, style.generations);
		const web = style.only === void 0;
		const show = (level) => style.only === void 0 || level <= style.only;
		const countries = countryOrder(data);
		const slot = (c) => {
			const i = countries.indexOf(c);
			return i < 0 || i >= 7 ? 7 : i;
		};
		const { column: W, gutter: G } = style;
		const chartTop = style.label * (web ? 7 : 6) + (style.title === void 0 ? 0 : style.label * 4);
		const y = linear().domain([lay.top, lay.bottom]).range([chartTop, chartTop + (lay.top - lay.bottom) * style.year]);
		const width = G * 2 + lay.columns * W;
		const footer = style.label * (web ? 6 : 7);
		const height = (y(lay.bottom) ?? 0) + footer;
		const cx = (p) => G + (p.column + .5) * W;
		const bar = Math.max(2, W * .26);
		const out = [];
		const push = (level, s) => {
			if (show(level)) out.push(s);
		};
		const history = data.history;
		if (style.title !== void 0) {
			push(1, `<text class="title lod-1" x="${n(G)}" y="${n(style.label * 2.6)}" font-size="${n(style.label * 2.2)}">${esc(style.title)}</text>`);
			const subtitle = `${lay.people.length} people${style.generations === void 0 ? "" : `, ${style.generations} generations`}, ${lay.bottom}–${lay.top}. Each bar is a life; the newest generation is at the top.`;
			push(1, `<text class="subtitle lod-1" x="${n(G)}" y="${n(style.label * 4.2)}" font-size="${n(style.label * .9)}">${esc(subtitle)}</text>`);
		}
		const axis = [];
		for (let yr = Math.ceil(lay.bottom / 50) * 50; yr <= lay.top; yr += 50) {
			const yy = n(y(yr) ?? 0);
			const major = yr % 100 === 0;
			axis.push(`<line class="grid${major ? " major" : ""}" x1="${n(web ? 0 : G * .55)}" x2="${n(web ? width : width - G * .55)}" y1="${yy}" y2="${yy}"/>`);
			if (!web) {
				const fs = n(style.label * .85);
				axis.push(`<text class="axis" x="2" y="${yy}" font-size="${fs}" dy="-0.3em">${yr}</text>`);
				axis.push(`<text class="axis" x="${n(width - 2)}" y="${yy}" font-size="${fs}" text-anchor="end" dy="-0.3em">${yr}</text>`);
			}
		}
		push(1, `<g class="lod-1">${axis.join("")}</g>`);
		const left = [];
		const right = [];
		const webEras = [];
		(history?.eras ?? []).forEach((era, i) => {
			const where = lay.people.map((p) => [p, reached(era, p)]).filter((h) => h[1] !== null);
			const hit = where.map(([p]) => p);
			if (hit.length === 0) return;
			const key = `e${i}`;
			webEras.push({
				key,
				kind: "era",
				from: era.from,
				to: era.to,
				x0: 0,
				x1: 0,
				title: era.title,
				short: era.short,
				note: era.note,
				people: where.map(([p, place]) => ({
					id: p.person.id,
					place
				}))
			});
			const x0 = G + Math.min(...hit.map((p) => p.column)) * W;
			const x1 = G + (Math.max(...hit.map((p) => p.column)) + 1) * W;
			const top = y(era.to + 1) ?? 0;
			const bottom = y(era.from) ?? 0;
			const h = Math.max(bottom - top, style.year * 2);
			push(1, `<rect class="era lod-1" data-era="${key}" x="${n(x0)}" y="${n(top)}" width="${n(x1 - x0)}" height="${n(h)}"><title>${esc(`${era.title}, ${era.from}–${era.to}. ${era.note}`)}</title></rect><path class="era-edge lod-1" data-era="${key}" d="M${n(x0)} ${n(top)} H${n(x1)} M${n(x0)} ${n(top + h)} H${n(x1)}"/>`);
			const last = webEras[webEras.length - 1];
			if (last !== void 0 && last.key === key) {
				last.x0 = x0;
				last.x1 = x1;
			}
			if (web) return;
			const textW = G * .8;
			const noteLines = era.note === "" || !show(3) ? 0 : 3;
			left.push({
				y: top + h / 2,
				height: style.label * 2.4 + noteLines * style.detail * 1.25,
				draw: (yy) => {
					const x = G * .08;
					const parts = [
						`<text class="era-title" x="${n(x)}" y="${n(yy + style.label)}" font-size="${n(style.label)}">${esc(era.title)}</text>`,
						`<text class="era-years" x="${n(x)}" y="${n(yy + style.label * 2)}" font-size="${n(style.label * .75)}">${era.from === era.to ? era.from : `${era.from}–${era.to}`}</text>`,
						`<path class="leader" d="M${n(x + textW)} ${n(yy + style.label * .6)} H${n(x0)} V${n(top + h / 2)}"/>`
					];
					if (noteLines > 0) parts.push(wrap(era.note, x, yy + style.label * 2.4 + style.detail * 1.3, textW, style.detail, "era-note lod-3", 3));
					return parts.join("");
				}
			});
		});
		const curve = linkHorizontal();
		for (const l of lay.links) {
			if (l.again) continue;
			if (l.child.person.living && l.child.person.born === null) continue;
			const attrsOf = `data-child="${esc(l.child.person.id)}" data-parent="${esc(l.parent.person.id)}" data-label="${l.label}"`;
			if (l.parent.person.living && l.parent.person.born === null) {
				const d = curve({
					source: [cx(l.parent), chartTop - style.label * .4],
					target: [cx(l.child), y(l.child.span.to) ?? 0]
				});
				if (d !== null) push(1, `<path class="link ${l.label} lod-1" ${attrsOf} d="${d}"/>`);
				continue;
			}
			const yb = y(l.child.span.from) ?? 0;
			const parentEnd = y(Math.max(l.parent.span.from, Math.min(l.parent.span.to, l.child.span.from))) ?? 0;
			const d = curve({
				source: [cx(l.parent), parentEnd + style.year * .5],
				target: [cx(l.child), yb]
			});
			if (d !== null) push(1, `<path class="link ${l.label} lod-1" ${attrsOf} d="${d}"/>`);
		}
		const markers = [];
		const people = [];
		const webMoments = [];
		const voyagesByKey = /* @__PURE__ */ new Map();
		for (const p of lay.people) {
			const x = cx(p);
			const living = p.person.living;
			const yTo = y(p.span.to) ?? 0;
			const yFrom = y(p.span.from) ?? 0;
			const details = [
				p.person.born?.place?.text === void 0 ? "" : `b. ${p.person.born.place.text}`,
				p.person.occupation ?? "",
				p.person.died?.place?.text === void 0 ? "" : `d. ${p.person.died.place.text}`
			].filter((t) => t !== "");
			const again = [];
			for (const [rel, link] of [["father", p.person.father], ["mother", p.person.mother]]) {
				const l = link === null ? void 0 : lay.links.find((k) => k.child === p && k.parent.person.id === link.id);
				if (l?.again === true) again.push({
					rel,
					id: l.parent.person.id,
					name: l.parent.person.name
				});
			}
			if (web) {
				const place = p.person.born?.place ?? p.person.died?.place ?? null;
				people.push({
					id: p.person.id,
					x,
					top: living && p.person.born === null ? p.person.generation <= 2 ? chartTop - style.label * 2.2 : y(Math.min(p.span.to, p.span.from + 60)) ?? yTo : yTo,
					bottom: living && p.person.born === null ? p.person.generation <= 2 ? chartTop - style.label * .6 : yFrom : yFrom,
					name: p.person.name,
					years: years(p),
					detail: details.join(" · "),
					place: place === null ? "" : place.region === null ? place.country : `${place.region}, ${place.country}`,
					gen: p.person.generation,
					page: p.person.page ?? "",
					estFrom: !p.span.fromKnown,
					estTo: !p.span.toKnown && !living,
					living,
					from: p.span.from,
					to: p.span.to,
					portrait: p.person.portrait,
					father: p.person.father,
					mother: p.person.mother,
					again
				});
			}
			if (living && p.person.born === null) continue;
			const later = p.homes.later;
			const segs = later === void 0 ? [[
				yTo,
				yFrom,
				p.homes.first
			]] : [[
				yTo,
				y(later.year) ?? 0,
				later.country
			], [
				y(later.year) ?? 0,
				yFrom,
				p.homes.first
			]];
			const parts = [];
			for (const [a, b, c] of segs) parts.push(`<rect class="bar c${slot(c)}" x="${n(x - bar / 2)}" y="${n(a)}" width="${n(bar)}" height="${n(Math.max(b - a, 1))}" rx="${n(bar / 2)}"/>`);
			const fade = Math.min(style.year * 8, yFrom - yTo);
			if (!p.span.toKnown && !living) parts.push(`<rect class="est" data-est="to" x="${n(x - bar / 2 - .5)}" y="${n(yTo - .5)}" width="${n(bar + 1)}" height="${n(fade + .5)}" fill="url(#fade-down)"/>`);
			if (!p.span.fromKnown) parts.push(`<rect class="est" data-est="from" x="${n(x - bar / 2 - .5)}" y="${n(yFrom - fade)}" width="${n(bar + 1)}" height="${n(fade + .5)}" fill="url(#fade-up)"/>`);
			if (living) parts.push(`<path class="arrow" d="M${n(x - bar)} ${n(yTo + bar)} L${n(x)} ${n(yTo - bar * .4)} L${n(x + bar)} ${n(yTo + bar)}"/>`);
			const tip = `${p.person.name}${years(p) === "" ? "" : `, ${years(p)}`}`;
			const href = p.person.page ?? "";
			push(1, `<a class="person lod-1" data-id="${esc(p.person.id)}"${href === "" || web ? "" : ` href="${esc(href)}"`}><title>${esc(tip)}</title>${parts.join("")}</a>`);
			if (!web) {
				const room = yFrom - yTo - style.year * 2;
				const tx = x + bar / 2 + style.name * .25;
				const ty = yTo + style.year;
				const name = fit(`${p.person.name}  ${years(p)}`, room + style.year * 3, style.name);
				if (name !== "") push(2, `<text class="name lod-2" font-size="${n(style.name)}" transform="translate(${n(tx)} ${n(ty)}) rotate(90)" dy="0.8em">${esc(name)}</text>`);
				const used = textWidth(name, style.name) + style.name;
				const detail = fit(details.join(" · "), room - used, style.detail);
				if (detail !== "") push(3, `<text class="detail lod-3" font-size="${n(style.detail)}" transform="translate(${n(tx)} ${n(ty + used)}) rotate(90)" dy="1.1em">${esc(detail)}</text>`);
			}
			p.person.moments.forEach((m, mi) => {
				if (m.kind === "voyage") return;
				const ym = y(Math.min(Math.max(m.year, p.span.from), p.span.to)) ?? 0;
				const key = `${p.person.id}-${mi}`;
				const shape = m.kind === "military" ? star(x, ym, Math.min(bar * 1.5, 6)) : field(x, ym, Math.min(bar * 1.3, 5));
				const what = m.what ?? m.title;
				markers.push(`<g class="moment ${m.kind} lod-1" data-moment="${esc(key)}"><title>${esc(`${p.person.name}: ${what}, ${m.year}`)}</title>${shape}</g>`);
				webMoments.push({
					key,
					person: p.person.id,
					kind: m.kind,
					year: m.year,
					bound: m.bound,
					x,
					y: ym,
					what: m.what ?? "",
					note: m.note ?? "",
					place: m.place?.text ?? "",
					source: m.source ?? ""
				});
			});
			const crossings = [];
			for (const m of p.person.moments.filter((q) => q.kind === "voyage")) {
				const same = crossings.find((c) => c.some((o) => Math.abs(o.year - m.year) <= 1));
				if (same !== void 0) same.push(m);
				else crossings.push([m]);
			}
			for (const c of crossings) {
				const pic = c.flatMap((m) => m.pictures)[0];
				const cites = c.flatMap((m) => m.cites);
				const ship = history?.ships.find((sc) => cites.includes(sc.source))?.ship;
				const note = c.map((m) => m.note).find((t) => t !== null && /ship|steamer|on the /i.test(t)) ?? c.map((m) => m.note).find((t) => t !== null) ?? null;
				const town = (m) => m?.place?.text.split(",")[0]?.replace(/\s*\(.*\)$/, "").trim() ?? "";
				const fromTown = town(c.find((m) => m.title === "Emigrated"));
				const toTown = town(c.find((m) => m.title === "Arrived"));
				const route = fromTown !== "" && toTown !== "" ? `${fromTown} → ${toTown}` : fromTown !== "" ? `from ${fromTown}` : toTown !== "" ? `to ${toTown}` : "";
				const key = pic?.file ?? (ship === void 0 ? `${p.person.id}-${c[0]?.year ?? 0}` : `${ship}-${c[0]?.year ?? 0}`);
				const year = Math.min(...c.map((m) => m.year));
				const v = voyagesByKey.get(key);
				if (v === void 0) voyagesByKey.set(key, {
					year,
					pic,
					ship,
					note,
					route,
					people: [p]
				});
				else {
					v.people.push(p);
					if (v.route === "") v.route = route;
				}
				push(1, `<g class="voyage-mark lod-1" data-voyage="${esc(key)}">${ship_(x, y(Math.min(Math.max(year, p.span.from), p.span.to)) ?? 0, Math.min(bar * 1.4, 6))}</g>`);
			}
		}
		const taken = web ? [] : [
			{
				x: -1e6,
				y: -1e6,
				w: 1e6 + G,
				h: 2e6
			},
			{
				x: width - G,
				y: -1e6,
				w: 1e6,
				h: 2e6
			},
			{
				x: -1e6,
				y: -1e6,
				w: 2e6,
				h: 1e6 + chartTop
			},
			{
				x: -1e6,
				y: (y(lay.bottom) ?? 0) - style.label * 4.6,
				w: 2e6,
				h: 1e6
			}
		];
		const bars = lay.people.filter((q) => !(q.person.living && q.person.born === null)).map((q) => ({
			x: cx(q) - W * .5,
			y: y(q.span.to) ?? 0,
			w: W,
			h: (y(q.span.from) ?? 0) - (y(q.span.to) ?? 0)
		}));
		const sorted = [...voyagesByKey.entries()].sort(([, a], [, b]) => (a.pic === void 0 ? 1 : 0) - (b.pic === void 0 ? 1 : 0) || a.year - b.year);
		const webVoyages = [];
		for (const [key, v] of sorted) {
			const first = v.people[0];
			if (first === void 0) continue;
			const names = v.people.length > 2 ? `${first.person.name} and ${v.people.length - 1} others` : v.people.map((q) => q.person.name).join(" and ");
			const yv = y(v.year) ?? 0;
			if (web) {
				webVoyages.push({
					key,
					year: v.year,
					x: cx(first),
					y: yv,
					people: v.people.map((q) => q.person.id),
					names,
					ship: v.ship ?? "",
					route: v.route,
					note: v.note ?? "",
					picture: v.pic ?? null
				});
				continue;
			}
			const w = v.pic === void 0 ? W * 6 : W * 7;
			const h = v.pic === void 0 ? 0 : w * .62;
			const title = v.ship === void 0 ? `Sailed ${v.year}` : `Sailed ${v.year}, ${v.ship.replace(/^SS /, "")}`;
			const nameSize = style.detail;
			const titleSize = style.name * .85;
			const nameLines = Math.min(3, Math.ceil(textWidth(names, nameSize) / w));
			const boxH = h + titleSize * 1.4 + nameLines * nameSize * 1.25 + (show(3) && v.route !== "" ? nameSize * 1.4 : 0);
			const at = findSpace({
				x: cx(first),
				y: yv
			}, w, boxH, [...bars, ...taken], W, style.year);
			taken.push({
				x: at.x - 2,
				y: at.y - 2,
				w: w + 4,
				h: boxH + 4
			});
			const leaders = v.people.map((q) => `<path class="leader ship-leader" d="M${n(cx(q))} ${n(yv)} L${n(at.x + (cx(q) < at.x ? 0 : w))} ${n(at.y + Math.max(h, titleSize) / 2)}"/>`).join("");
			const picture = v.pic === void 0 ? "" : image(v.pic, at.x, at.y, w, h, "pic");
			const t1 = `<text class="callout-title" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.05)}" font-size="${n(titleSize)}">${esc(title)}</text>`;
			const t2 = wrap(names, at.x, at.y + h + titleSize * 1.4 + nameSize, w, nameSize, "callout-names", 3);
			const t3 = show(3) && v.route !== "" ? `<text class="callout-note lod-3" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.4 + nameLines * nameSize * 1.25 + nameSize)}" font-size="${n(nameSize)}">${esc(v.route)}</text>` : "";
			push(2, `<g class="lod-2 voyage-callout"><rect class="callout-bg" x="${n(at.x - 1)}" y="${n(at.y - 1)}" width="${n(w + 2)}" height="${n(boxH + 2)}"/>${leaders}${picture}${t1}${t2}${t3}</g>`);
		}
		if (!web) {
			const faceW = style.only === 1 ? W * 2.4 : W * 3;
			const faceH = faceW * 4 / 3;
			for (const p of [...lay.people].sort((a, b) => a.person.generation - b.person.generation)) {
				const pic = p.person.portrait;
				if (pic === null) continue;
				const adult = Math.min(p.span.from + 30, (p.span.from + p.span.to) / 2);
				const near = {
					x: cx(p),
					y: y(adult) ?? 0
				};
				const at = findSpace(near, faceW, faceH, [...bars.filter((b) => Math.abs(b.x + W / 2 - near.x) > 1), ...taken], W, style.year);
				taken.push({
					x: at.x - 2,
					y: at.y - 2,
					w: faceW + 4,
					h: faceH + 4
				});
				const box = portraitBox(pic);
				const id = `face-${esc(p.person.id)}`;
				push(1, `<g class="face lod-1"><path class="leader" d="${at.x > near.x ? `M${n(near.x)} ${n(near.y)} L${n(at.x)} ${n(at.y + faceH / 2)}` : `M${n(near.x)} ${n(near.y)} L${n(at.x + faceW)} ${n(at.y + faceH / 2)}`}"/><clipPath id="${id}"><rect x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" rx="${n(faceW * .08)}"/></clipPath><g clip-path="url(#${id})"><svg x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" viewBox="${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)}" preserveAspectRatio="xMidYMid slice"><image href="${esc(pic.file)}" width="${pic.width}" height="${pic.height}"/></svg></g><rect class="frame" x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" rx="${n(faceW * .08)}"/></g>`);
			}
		}
		out.push(...markers);
		(history?.events ?? []).forEach((ev, i) => {
			const where = lay.people.map((p) => [p, reached(ev, p)]).filter((h) => h[1] !== null);
			const hit = where.map(([p]) => p);
			if (hit.length === 0) return;
			const key = `v${i}`;
			const xs = hit.map((p) => cx(p));
			const x0 = Math.min(...xs) - bar * 2;
			const x1 = Math.max(...xs) + bar * 2;
			webEras.push({
				key,
				kind: "event",
				from: ev.from,
				to: ev.to,
				x0,
				x1,
				title: ev.title,
				short: ev.short,
				note: ev.note,
				people: where.map(([p, place]) => ({
					id: p.person.id,
					place
				}))
			});
			const ye = y(ev.from) ?? 0;
			push(2, `<line class="event-line lod-2" data-era="${key}" x1="${n(x0)}" x2="${n(x1)}" y1="${n(ye)}" y2="${n(ye)}"/>`);
			if (web || !show(2)) return;
			const w = G * .8;
			right.push({
				y: ye,
				height: style.label * 1.9 + (show(3) && ev.note !== "" ? style.detail * 3.8 : 0),
				draw: (yy) => `<g class="event"><text class="event-title" x="${n(width - G * .88)}" y="${n(yy + style.label * .8)}" font-size="${n(style.label * .85)}">${esc(ev.title)}</text><text class="era-years" x="${n(width - G * .88)}" y="${n(yy + style.label * 1.65)}" font-size="${n(style.label * .7)}">${ev.from === ev.to ? ev.from : `${ev.from}–${ev.to}`}</text>${show(3) && ev.note !== "" ? wrap(ev.note, width - G * .88, yy + style.label * 1.9 + style.detail * 1.2, w, style.detail, "lod-3 callout-note", 3) : ""}<path class="leader" d="M${n(width - G * .92)} ${n(yy + style.label * .5)} H${n(width - G)}"/></g>`
			});
		});
		const webPlaces = [];
		(history?.family ?? []).forEach((fm, i) => {
			const p = lay.byId.get(fm.person.replaceAll("@", ""));
			const pic = fm.image;
			if (p === void 0 || pic === null) return;
			const ym = y(Math.min(Math.max(fm.year, p.span.from), p.span.to)) ?? 0;
			if (web) {
				webPlaces.push({
					key: `f${i}`,
					person: p.person.id,
					year: fm.year,
					x: cx(p),
					y: ym,
					title: fm.title,
					note: fm.note,
					picture: pic
				});
				return;
			}
			if (!show(2)) return;
			const w = W * 5;
			const h = w * .66;
			const titleSize = style.detail * 1.1;
			const boxH = h + titleSize * 1.5;
			const at = findSpace({
				x: cx(p),
				y: ym
			}, w, boxH, [...bars, ...taken], W, style.year);
			taken.push({
				x: at.x - 2,
				y: at.y - 2,
				w: w + 4,
				h: boxH + 4
			});
			const leader = `<path class="leader" d="M${n(cx(p))} ${n(ym)} L${n(at.x + (cx(p) < at.x ? 0 : w))} ${n(at.y + h / 2)}"/>`;
			push(2, `<g class="lod-2 place-callout"><rect class="callout-bg" x="${n(at.x - 1)}" y="${n(at.y - 1)}" width="${n(w + 2)}" height="${n(boxH + 2)}"/>${leader}${image(pic, at.x, at.y, w, h, "pic")}<text class="callout-title" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.1)}" font-size="${n(titleSize)}">${esc(fit(fm.title, w, titleSize))}</text></g>`);
		});
		if (!web) {
			out.push(`<g class="margin">${stack(left, chartTop)}</g>`);
			if (show(2)) out.push(`<g class="margin">${stack(right, chartTop)}</g>`);
		}
		if (!web) out.push(lineLabels(lay, style, cx, y, chartTop, show));
		if (!web) {
			const legend = [];
			let lx = G;
			const ly = (y(lay.bottom) ?? 0) + style.label * 2.5;
			for (const { slot: i, label } of legendOf(data, lay)) {
				legend.push(`<rect class="bar c${i}" x="${n(lx)}" y="${n(ly - style.label * .7)}" width="${n(style.label * 1.6)}" height="${n(style.label * .7)}" rx="2"/><text class="legend" x="${n(lx + style.label * 2)}" y="${n(ly)}" font-size="${n(style.label * .85)}">${esc(label)}</text>`);
				lx += style.label * 2.6 + textWidth(label, style.label * .85);
			}
			const keys = [
				["link proven", "Parent link proven by a record"],
				["link supported", "Supported by several records"],
				["link traditional", "From family tradition or a compiled book"],
				["link open", "Not yet settled"]
			];
			let kx = G;
			const ky = ly + style.label * 1.8;
			for (const [cls, label] of keys) {
				legend.push(`<path class="${cls}" d="M${n(kx)} ${n(ky - style.label * .3)} h${n(style.label * 2)}"/><text class="legend" x="${n(kx + style.label * 2.4)}" y="${n(ky)}" font-size="${n(style.label * .85)}">${label}</text>`);
				kx += style.label * 3 + textWidth(label, style.label * .85);
			}
			legend.push(`<g class="voyage-mark">${ship_(kx + style.label, ky - style.label * .3, style.label * .6)}</g><text class="legend" x="${n(kx + style.label * 2)}" y="${n(ky)}" font-size="${n(style.label * .85)}">A voyage; the bar's colour changes with the country</text>`);
			legend.push(`<text class="legend" x="${n(G)}" y="${n(ky + style.label * 1.6)}" font-size="${n(style.label * .85)}">A faded end means the year is estimated. Tinted bands are the eras in the margin, over the people they reached.</text>`);
			push(1, `<g class="legend-box lod-1">${legend.join("")}</g>`);
		}
		return {
			svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" ${attrs}><defs><linearGradient id="fade-down" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient><linearGradient id="fade-up" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient></defs><g class="viewport">${out.join("\n")}</g></svg>`,
			web: web ? {
				top: lay.top,
				bottom: lay.bottom,
				chartTop,
				yearUnit: style.year,
				column: W,
				width,
				height,
				root: data.root,
				people,
				voyages: webVoyages,
				places: webPlaces,
				moments: webMoments,
				lines: familyLines(lay, cx, W),
				eras: webEras.sort((a, b) => a.from - b.from),
				countries: legendOf(data, lay)
			} : null,
			width,
			height,
			layout: lay
		};
	}
	/** A small field: a square of furrows, centred on (x, y). */
	function field(x, y, r) {
		return `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(r * 2)}" height="${n(r * 2)}" rx="${n(r * .2)}"/><path class="furrow" d="M${n(x - r)} ${n(y - r / 3)} H${n(x + r)} M${n(x - r)} ${n(y + r / 3)} H${n(x + r)} M${n(x)} ${n(y - r)} V${n(y + r)}"/>`;
	}
	/** A small ship: hull and mast, centred on (x, y). */
	function ship_(x, y, r) {
		return `<path d="M${n(x - r)} ${n(y)} h${n(r * 2)} l${n(-r * .35)} ${n(r * .55)} h${n(-r * 1.3)} Z M${n(x)} ${n(y - r * .95)} v${n(r * .95)} M${n(x)} ${n(y - r * .9)} l${n(r * .6)} ${n(r * .7)} h${n(-r * .6)}"/>`;
	}
	var overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
	/**
	* The free spot nearest `near` for a `w` by `h` box: tried on a widening ring of steps of a
	* column across and a few years up or down, later (higher) years first, where there are fewer
	* bars. Falls back to the spot itself.
	*/
	function findSpace(near, w, h, busy, col, year) {
		const stepY = year * 4;
		for (let r = 1; r < 60; r++) for (let dy = -r; dy <= r; dy++) for (const dx of [r - Math.abs(dy), -(r - Math.abs(dy))]) {
			const box = {
				x: near.x + dx * col + (dx < 0 ? -w : col * .6),
				y: near.y - h / 2 + dy * stepY,
				w,
				h
			};
			if (!busy.some((b) => overlaps(box, b))) return {
				x: box.x,
				y: box.y
			};
		}
		return {
			x: near.x + col,
			y: near.y - h / 2
		};
	}
	function star(x, y, r) {
		const pts = [];
		for (let i = 0; i < 10; i++) {
			const a = Math.PI / 5 * i - Math.PI / 2;
			const rr = i % 2 === 0 ? r : r * .45;
			pts.push(`${n(x + rr * Math.cos(a))},${n(y + rr * Math.sin(a))}`);
		}
		return `<polygon points="${pts.join(" ")}"/>`;
	}
	/** Text cut to fit `room` units, with an ellipsis; empty when not even a word fits. */
	function fit(text, room, size) {
		if (textWidth(text, size) <= room) return text;
		const chars = Math.floor(room / (size * .52)) - 1;
		return chars < 6 ? "" : `${text.slice(0, chars).trimEnd()}…`;
	}
	/** Text wrapped into at most `lines` lines of `width` units. */
	function wrap(text, x, y, width, size, cls, lines) {
		const per = Math.max(8, Math.floor(width / (size * .5)));
		const out = [];
		let line = "";
		for (const word of text.split(/\s+/)) if ((line + " " + word).trim().length > per) {
			out.push(line);
			line = word;
		} else line = (line + " " + word).trim();
		if (line !== "") out.push(line);
		const shown = out.slice(0, lines);
		if (out.length > lines && shown.length > 0) shown[shown.length - 1] = `${shown[shown.length - 1] ?? ""}…`;
		return `<text class="${cls}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}">${shown.map((l, i) => `<tspan x="${n(x)}" dy="${i === 0 ? 0 : n(size * 1.25)}">${esc(l)}</tspan>`).join("")}</text>`;
	}
	/**
	* The root and their parents by name above the chart, and under it the family lines: a bracket
	* over the columns of each grandparent's and great-grandparent's ancestry, with their surname.
	*/
	function lineLabels(lay, style, cx, y, chartTop, show) {
		if (!show(1)) return "";
		const out = [];
		const W = style.column;
		for (const [i, gen] of [0, 1].entries()) {
			const size = style.label * (gen === 0 ? 1.25 : 1);
			const ry = chartTop - style.label * (gen === 0 ? 3.6 : 1.6);
			let next = -1e400;
			for (const p of lay.people.filter((q) => q.person.generation === gen).sort((a, b) => cx(a) - cx(b))) {
				const w = textWidth(p.person.name, size);
				const x = Math.max(cx(p) - w / 2, next);
				next = x + w + size;
				const living = p.person.living && p.person.born === null;
				const barTop = living ? chartTop - style.label * .4 : y(p.span.to) ?? chartTop;
				if (i > 0 || !living) out.push(`<path class="leader" d="M${n(x + w / 2)} ${n(ry + size * .3)} L${n(cx(p))} ${n(barTop)}"/>`);
				out.push(`<text class="line-label${living ? " living" : ""}" x="${n(x + w / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(p.person.name)}</text>`);
			}
		}
		const base = (y(lay.bottom) ?? 0) - style.label * .2;
		for (const [i, gen] of [3, 2].entries()) {
			const size = style.label * (gen === 2 ? 1.1 : .95);
			const ry = base - i * style.label * 2.2;
			for (const p of lay.people.filter((q) => q.person.generation === gen)) {
				const x0 = style.gutter + p.range[0] * W + W * .15;
				const x1 = style.gutter + (p.range[1] + 1) * W - W * .15;
				const label = surname(p.person.name);
				out.push(`<path class="bracket" d="M${n(x0)} ${n(ry - size * 1.3)} v${n(size * .4)} H${n(x1)} v${n(-size * .4)}"/>`);
				out.push(`<text class="line-label" x="${n((x0 + x1) / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(label)}</text>`);
			}
		}
		return `<g class="lines lod-1">${out.join("")}</g>`;
	}
	// src/lib/lifelines/lineage.ts
	var RELS = [
		"anc",
		"desc",
		"line"
	];
	var walk = (start, known, next) => {
		const seen = /* @__PURE__ */ new Set();
		if (!known.has(start)) return seen;
		const queue = [start];
		for (let i = 0; i < queue.length; i++) {
			const id = queue[i];
			if (seen.has(id)) continue;
			seen.add(id);
			for (const n of next(id)) if (!seen.has(n)) queue.push(n);
		}
		return seen;
	};
	/** The person and everyone above them. */
	function ancestorsOf(people, id) {
		const byId = new Map(people.map((p) => [p.id, p]));
		return walk(id, new Set(byId.keys()), (q) => {
			const p = byId.get(q);
			return p === void 0 ? [] : [p.father?.id, p.mother?.id].filter((x) => x !== void 0);
		});
	}
	/** The person and every line down from them. */
	function descendantsOf(people, id) {
		const children = /* @__PURE__ */ new Map();
		for (const p of people) for (const l of [p.father, p.mother]) {
			if (l === null) continue;
			const list = children.get(l.id);
			if (list === void 0) children.set(l.id, [p.id]);
			else list.push(p.id);
		}
		return walk(id, new Set(people.map((p) => p.id)), (q) => children.get(q) ?? []);
	}
	/** Generations back from `root` to each of their ancestors, by the shortest way. */
	function generationsFrom(people, root) {
		const byId = new Map(people.map((p) => [p.id, p]));
		const out = /* @__PURE__ */ new Map();
		if (!byId.has(root)) return out;
		out.set(root, 0);
		const queue = [root];
		for (let i = 0; i < queue.length; i++) {
			const id = queue[i];
			const p = byId.get(id);
			const g = (out.get(id) ?? 0) + 1;
			for (const l of [p?.father, p?.mother]) if (l != null && byId.has(l.id) && !out.has(l.id)) {
				out.set(l.id, g);
				queue.push(l.id);
			}
		}
		return out;
	}
	/** The people a choice keeps, before the evidence filter. */
	function inScope(people, s) {
		if (s.rel === "anc") return ancestorsOf(people, s.of);
		if (s.rel === "desc") return descendantsOf(people, s.of);
		return /* @__PURE__ */ new Set([...ancestorsOf(people, s.of), ...descendantsOf(people, s.of)]);
	}
	/** The people in `ids`, with only the links between them. */
	var among = (people, ids) => people.filter((p) => ids.has(p.id)).map((p) => ({
		id: p.id,
		father: p.father !== null && ids.has(p.father.id) ? p.father : null,
		mother: p.mother !== null && ids.has(p.mother.id) ? p.mother : null
	}));
	/**
	* Who the chart shows: of the people the evidence filter shows (`shown`), those the choice keeps
	* by links the filter shows, joined to whoever the chart is drawn from. When the filter hides the
	* person themselves, the choice is set aside and `shown` comes back as it is.
	*/
	function narrow(people, root, shown, s) {
		if (s === null || !shown.has(s.of)) return new Set(shown);
		const seen = among(people, shown);
		return ancestorsOf(among(seen, inScope(seen, s)), scopeRoot(root, s));
	}
	/** Whom the chart is drawn from: the person, for their ancestors; otherwise the root. */
	var scopeRoot = (root, s) => s !== null && s.rel === "anc" ? s.of : root;
	/** The choice as the address keeps it: `of=I12&rel=desc`. */
	var scopeToHash = (s) => s === null ? [] : [`of=${s.of}`, `rel=${s.rel}`];
	function scopeFromHash(h) {
		const of = h.get("of");
		if (of === null || !/^[\w-]+$/.test(of)) return null;
		const rel = h.get("rel");
		return {
			of,
			rel: RELS.find((r) => r === rel) ?? "desc"
		};
	}
	var sameScope = (a, b) => a === null ? b === null : b !== null && a.of === b.of && a.rel === b.rel;
	/** What the chip says: "descendants of Ada Example". */
	var scopeWords = (s, name) => s.rel === "anc" ? `ancestors of ${name}` : s.rel === "desc" ? `descendants of ${name}` : `${name}'s line`;
	/**
	* The smallest zoom. `unit` is screen pixels per drawing unit at zoom 1; `ax` and `ay` stretch
	* width and time. Never above 1, so the page's own fit is always reachable.
	*/
	function minZoom(view, drawing, unit, ax, ay) {
		const fit = Math.min(view.w / (unit * drawing.w * ax), view.h / (unit * drawing.h * ay));
		return Math.min(1, fit * .9);
	}
	/**
	* The view that shows the whole drawing in the part of the screen `room` (x, y, w, h), centred,
	* with `margin` pixels clear on every side. No stretch: fitting resets it.
	*/
	function fitAll(room, drawing, unit, margin = 12) {
		const w = Math.max(1, room.w - margin * 2);
		const h = Math.max(1, room.h - margin * 2);
		const k = Math.min(w / (unit * drawing.w), h / (unit * drawing.h));
		return {
			k,
			x: room.x + (room.w - k * unit * drawing.w) / 2,
			y: room.y + (room.h - k * unit * drawing.h) / 2
		};
	}
	/**
	* The view that shows all of `box` in `room`, centred, with `pad` (a share of the room) clear on
	* each side, keeping the stretch `ax`, `ay`. A box smaller than `least` (drawing units) is framed
	* as if that size, so a one-year event on one person opens a readable stretch around it rather
	* than the deepest zoom; and the zoom never goes below `floor`.
	*/
	function frameBox(room, box, unit, ax, ay, least, pad = .05, floor = 0) {
		const bw = Math.max(box.x1 - box.x0, least.w);
		const bh = Math.max(box.y1 - box.y0, least.h);
		const k = Math.min(400, Math.max(floor, Math.min(room.w * (1 - 2 * pad) / (unit * ax * bw), room.h * (1 - 2 * pad) / (unit * ay * bh))));
		const cx = (box.x0 + box.x1) / 2;
		const cy = (box.y0 + box.y1) / 2;
		return {
			k,
			x: room.x + room.w / 2 - k * unit * ax * cx,
			y: room.y + room.h / 2 - k * unit * ay * cy
		};
	}
	// src/scripts/lifelines.ts
	var isLevel = (v) => v === 1 || v === 2 || v === 3;
	var LEVEL_NAMES = {
		1: "overview",
		2: "people",
		3: "full"
	};
	var KEY = "gedcheck-lifelines-level";
	/** Screen sizes, in CSS pixels. */
	var NAME_PX = 13;
	var DETAIL_PX = 11.5;
	var FACE_SMALL = [33, 44];
	var FACE_LARGE = [48, 64];
	var SHIP = [78, 52];
	var PLACE = [72, 54];
	/** Room above the chart for the root, parents and grandparents by name. */
	var HEADER = 124;
	var hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
	function readLevel() {
		try {
			const v = Number(localStorage.getItem(KEY));
			return isLevel(v) ? v : 1;
		} catch {
			return 1;
		}
	}
	function saveLevel(level) {
		try {
			localStorage.setItem(KEY, String(level));
		} catch {}
	}
	var el = (tag, cls, text) => {
		const e = document.createElement(tag);
		if (cls !== "") e.className = cls;
		if (text !== void 0) e.textContent = text;
		return e;
	};
	function start() {
		const frame = document.querySelector(".ll-frame");
		const svg0 = frame?.querySelector("svg.ll");
		const view0 = svg0?.querySelector("g.viewport");
		const over = frame?.querySelector(".ll-over");
		const json = document.getElementById("ll-data")?.textContent;
		if (!frame || !svg0 || !view0 || !over || json === void 0 || json === null) return;
		let svg = svg0;
		let view = view0;
		let data = JSON.parse(json);
		let byId = new Map(data.people.map((p) => [p.id, p]));
		const axis = document.querySelector(".ll-axis");
		const mini = document.querySelector(".ll-mini");
		const rail = document.querySelector(".ll-rail");
		const railList = rail?.querySelector("ol") ?? null;
		const card = document.querySelector(".ll-card");
		const under = frame.querySelector(".ll-under");
		const heads = document.querySelector(".ll-heads");
		const leaders = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		leaders.setAttribute("class", "ll-leaders");
		const measure = document.createElement("canvas").getContext("2d");
		const width = (text, px, weight) => {
			if (measure === null) return text.length * px * .55;
			measure.font = `${weight} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
			return measure.measureText(text).width;
		};
		let chosen = readLevel();
		let t = identity$2;
		let focus = null;
		const tapped = /* @__PURE__ */ new Set();
		let movingTimer = 0;
		let moved = false;
		let highlighted = null;
		let lineOn = null;
		let ax = 1;
		let ay = 1;
		let mode = "both";
		const ASPECT = [.25, 8];
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		/** Screen pixels per drawing unit at zoom 1: the drawing's width fitted to the frame's. */
		let frameW = frame.clientWidth;
		let frameH = frame.clientHeight;
		const base = () => frameW / data.width;
		const phone = () => frameW < 700;
		/** The part of the frame not under the pinned axis, timeline and rail. */
		const inset = () => {
			const w = frameW;
			const h = frameH;
			const open = rail?.classList.contains("closed") === false;
			if (phone()) return {
				x: 40,
				y: 84,
				w: w - 40,
				h: h - 84 - (open ? 132 : 40)
			};
			const left = 136 + (open ? 250 : 0);
			return {
				x: left,
				y: 26,
				w: w - left,
				h: h - 26
			};
		};
		const sx = (x) => t.k * ax * base() * x + t.x;
		const sy = (y) => t.k * ay * base() * y + t.y;
		const dx = (screenX) => (screenX - t.x) / (t.k * ax * base());
		const yearAt = (screenY) => data.top - ((screenY - t.y) / (t.k * ay * base()) - data.chartTop) / data.yearUnit;
		const yOfYear = (year) => data.chartTop + (data.top - year) * data.yearUnit;
		/** Zoomed all the way out, the whole chart fits the view, whatever the stretch. */
		const lowestZoom = () => {
			const r = inset();
			return minZoom({
				w: r.w,
				h: r.h
			}, {
				w: data.width,
				h: data.height
			}, base(), ax, ay);
		};
		let settled = {
			k: t.k,
			x: t.x,
			y: t.y,
			ax,
			ay
		};
		let settleTimer = 0;
		let previewFrame = 0;
		const layers = () => [
			svg,
			over,
			...under ? [under] : []
		];
		const preview = () => {
			previewFrame = 0;
			const fx = t.k * ax / (settled.k * settled.ax);
			const fy = t.k * ay / (settled.k * settled.ay);
			const move = `translate(${t.x - fx * settled.x}px, ${t.y - fy * settled.y}px) scale(${fx}, ${fy})`;
			for (const l of layers()) l.style.transform = move;
			const r = inset();
			drawAxis(r);
			drawMini(r);
		};
		/** Draws the chart itself at the current view and drops the moving pictures. */
		const settle = () => {
			window.clearTimeout(settleTimer);
			if (previewFrame !== 0) cancelAnimationFrame(previewFrame);
			previewFrame = 0;
			view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k * ax} ${t.k * ay})`);
			for (const l of layers()) l.style.transform = "";
			settled = {
				k: t.k,
				x: t.x,
				y: t.y,
				ax,
				ay
			};
			behaviour.scaleExtent([lowestZoom(), 400]);
		};
		const paint = () => {
			if (previewFrame === 0) previewFrame = requestAnimationFrame(preview);
			window.clearTimeout(settleTimer);
			settleTimer = window.setTimeout(schedule, 120);
			saveHashSoon();
		};
		const clampAspect = () => {
			const ratio = Math.min(ASPECT[1], Math.max(ASPECT[0], ay / ax));
			ay = ax * ratio;
		};
		/** Stretches one axis by `ratio` about a screen point. */
		const stretch = (axis, ratio, px, py) => {
			if (axis === "time") {
				const before = ay;
				ay *= ratio;
				clampAspect();
				const r = ay / before;
				t = identity$2.translate(t.x, py - r * (py - t.y)).scale(t.k);
			} else {
				const before = ax;
				ax *= ratio;
				const ratioNow = ay / ax;
				if (ratioNow < ASPECT[0] || ratioNow > ASPECT[1]) ax = ay / Math.min(ASPECT[1], Math.max(ASPECT[0], ratioNow));
				const r = ax / before;
				t = identity$2.translate(px - r * (px - t.x), t.y).scale(t.k);
			}
			select_default(frame).property("__zoom", t);
			paint();
		};
		const behaviour = zoom_default().scaleExtent([.05, 400]).filter((e) => {
			if (e instanceof WheelEvent && (e.shiftKey || e.altKey)) return false;
			return (!(e instanceof MouseEvent) || e.button === 0) && !(e instanceof MouseEvent && e.ctrlKey && e.type !== "wheel");
		}).on("zoom", (event) => {
			const next = event.transform;
			if (event.sourceEvent !== null) moved = true;
			frame.classList.add("moving");
			window.clearTimeout(movingTimer);
			movingTimer = window.setTimeout(() => frame.classList.remove("moving"), 300);
			if (mode !== "both" && event.sourceEvent !== null && next.k !== t.k) {
				const ratio = next.k / t.k;
				const px = (next.x - ratio * t.x) / (1 - ratio);
				const py = (next.y - ratio * t.y) / (1 - ratio);
				stretch(mode, ratio, px, py);
				return;
			}
			t = next;
			paint();
		});
		const selection = select_default(frame);
		selection.call(behaviour).on("dblclick.zoom", null);
		frame.addEventListener("wheel", (e) => {
			if (!e.shiftKey && !e.altKey) return;
			e.preventDefault();
			const box = frame.getBoundingClientRect();
			const delta = e.deltaY === 0 ? e.deltaX : e.deltaY;
			stretch(e.shiftKey ? "time" : "width", 2 ** (-delta * .002), e.clientX - box.left, e.clientY - box.top);
		}, { passive: false });
		/** Moves the view to `target`, gliding over 600 ms unless motion is reduced. */
		let flight = 0;
		const glide = (target, toAx = ax, toAy = ay, then) => {
			moved = true;
			cancelAnimationFrame(flight);
			if (reduced) {
				ax = toAx;
				ay = toAy;
				selection.call(behaviour.transform, target);
				then?.();
				return;
			}
			const from = t;
			const [ax0, ay0] = [ax, ay];
			const start = performance.now();
			const ease = (u) => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
			const step = (now) => {
				const u = ease(Math.min(1, (now - start) / 600));
				const k = from.k * (target.k / from.k) ** u;
				ax = ax0 * (toAx / ax0) ** u;
				ay = ay0 * (toAy / ay0) ** u;
				selection.call(behaviour.transform, identity$2.translate(from.x + (target.x - from.x) * u, from.y + (target.y - from.y) * u).scale(k));
				if (u < 1) flight = requestAnimationFrame(step);
				else then?.();
			};
			flight = requestAnimationFrame(step);
		};
		/** Moves the view so drawing point (x, y) is at the middle of the free part, at zoom k. */
		const centred = (x, y, k, kx = ax, ky = ay) => {
			const r = inset();
			const b = base();
			return identity$2.translate(r.x + r.w / 2 - k * kx * b * x, r.y + r.h / 2 - k * ky * b * y).scale(k);
		};
		const centre = (x, y, k) => {
			selection.call(behaviour.transform, centred(x, y, k));
		};
		/** The first view: the root at the top centre, from today down to the great-grandparents'
		* births. The parents and grandparents are named in the rows above the chart even when
		* their bars are off to the side. */
		const home = () => {
			const deeper = data.people.filter((p) => p.gen <= 3 && !(p.living && p.years === ""));
			if (deeper.length === 0) return fit();
			const lowest = Math.max(...deeper.map((p) => p.bottom), data.chartTop + 40);
			const r = inset();
			const k = Math.max(lowestZoom(), Math.min((r.h - HEADER - 8) / (base() * (lowest + 10 - data.chartTop)), 400));
			const centreX = byId.get(data.root)?.x ?? data.width / 2;
			ax = 1;
			ay = 1;
			selection.call(behaviour.transform, identity$2.translate(r.x + r.w / 2 - k * base() * centreX, r.y + HEADER + 6 - k * base() * data.chartTop).scale(k));
		};
		/** Everyone the filter shows, top to bottom and side to side, with a small margin. */
		const fit = () => {
			const r = inset();
			ax = 1;
			ay = 1;
			const v = fitAll(r, {
				w: data.width,
				h: data.height
			}, base(), phone() ? 8 : 16);
			behaviour.scaleExtent([Math.min(lowestZoom(), v.k), 400]);
			selection.call(behaviour.transform, identity$2.translate(v.x, v.y).scale(v.k));
		};
		let hashTimer = 0;
		const saveHashSoon = () => {
			window.clearTimeout(hashTimer);
			hashTimer = window.setTimeout(() => {
				const r = inset();
				const parts = [
					`x=${(dx(r.x + r.w / 2) / data.width).toFixed(4)}`,
					`y=${Math.round(yearAt(r.y + r.h / 2))}`,
					`z=${t.k.toFixed(2)}`,
					`lod=${LEVEL_NAMES[chosen]}`
				];
				if (ax !== 1 || ay !== 1) parts.push(`sx=${ax.toFixed(2)}`, `sy=${ay.toFixed(2)}`);
				if (focus !== null) parts.push(`p=${encodeURIComponent(focus)}`);
				if (highlighted !== null) parts.push(`e=${highlighted}`);
				parts.push(...filterToHash(filter), ...scopeToHash(scope));
				const hash = `#${parts.join("&")}`;
				if (location.hash !== hash) history.replaceState(null, "", hash);
			}, 300);
		};
		const applyHash = () => {
			const params = new URLSearchParams(location.hash.slice(1));
			const num = (k, lo, hi) => {
				const v = Number(params.get(k));
				return params.has(k) && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : void 0;
			};
			const lod = params.get("lod");
			const level = Object.entries(LEVEL_NAMES).find(([, name]) => name === lod)?.[0] ?? "";
			if (isLevel(Number(level))) chosen = Number(level);
			const z = num("z", .01, 400);
			ax = num("sx", .05, 20) ?? 1;
			ay = num("sy", .05, 20) ?? 1;
			clampAspect();
			const wanted = filterFromHash(params);
			const wantedScope = scopeFromHash(params);
			if (!sameFilter(wanted, filter) || !sameScope(wantedScope, scope)) applyFilter(wanted, wantedScope);
			const e = params.get("e");
			if (e !== null && data.eras.some((q) => q.key === e)) setHighlight(e, false);
			const p = params.get("p");
			const person = p === null ? void 0 : byId.get(p);
			if (person !== void 0) {
				focus = person.id;
				centre(person.x, (person.top + person.bottom) / 2, z ?? 6);
				return true;
			}
			const x = num("x", 0, 1);
			const y = num("y", data.bottom, data.top);
			if (x === void 0 || y === void 0 || z === void 0) return false;
			centre(x * data.width, yOfYear(y), z);
			return true;
		};
		let pending = 0;
		const schedule = () => {
			if (pending === 0) pending = requestAnimationFrame(render);
		};
		const level = () => {
			const col = data.column * base() * t.k * ax;
			return Math.max(chosen, col >= 34 ? 3 : col >= 8 ? 2 : 1);
		};
		const portraitImg = (p, w, h) => {
			const box = cropBox(p);
			const scale = w / box.w;
			const wrap = el("div", "ll-face-img");
			const img = el("img", "");
			img.src = p.file;
			img.alt = "";
			img.style.width = `${p.width * scale}px`;
			img.style.height = `${p.height * scale}px`;
			img.style.left = `${-box.x * scale}px`;
			img.style.top = `${-box.y * scale}px`;
			wrap.style.width = `${w}px`;
			wrap.style.height = `${h}px`;
			wrap.append(img);
			return wrap;
		};
		const render = () => {
			pending = 0;
			settle();
			const lv = level();
			svg.dataset["lod"] = String(lv);
			svg.setAttribute("viewBox", `0 0 ${data.width} ${frameH / base()}`);
			svg.style.setProperty("--ll-px", String(base() * t.k));
			for (const b of document.querySelectorAll("[data-level]")) b.setAttribute("aria-pressed", String(Number(b.dataset["level"]) === chosen));
			const r = inset();
			const W = frameW;
			const H = frameH;
			const parts = [];
			const lines = [];
			const taken = [];
			const tools = document.querySelector(".ll-tools")?.getBoundingClientRect();
			const fr = frame.getBoundingClientRect();
			if (tools) taken.push({
				x: tools.left - fr.left - 4,
				y: tools.top - fr.top - 4,
				w: tools.width + 8,
				h: tools.height + 8
			});
			const visible = data.people.filter((p) => {
				const x = sx(p.x);
				return x > -40 && x < W + 40 && sy(p.bottom) > 0 && sy(p.top) < H;
			});
			const bars = visible.map((p) => ({
				x: sx(p.x) - 4,
				y: sy(p.top),
				w: 8,
				h: sy(p.bottom) - sy(p.top)
			}));
			const free = (rect, own) => rect.x >= r.x && rect.x + rect.w <= W && rect.y >= r.y && rect.y + rect.h <= r.y + r.h && !taken.some((q) => hits(q, rect)) && !bars.some((b) => b !== own && hits(b, rect));
			const place = (ax, ay, w, h, own) => {
				for (const dy of [
					0,
					-.7,
					.7,
					-1.4,
					1.4,
					-2.2,
					2.2
				]) for (const dx of [
					10,
					-10 - w,
					26,
					-26 - w
				]) {
					const rect = {
						x: ax + dx,
						y: ay - h / 2 + dy * h,
						w,
						h
					};
					if (free(rect, own)) return rect;
				}
				return null;
			};
			const nameOf = (p) => {
				const bx = sx(p.x);
				if (bx < r.x - 200 || bx > W) return;
				const bottom = sy(p.bottom);
				if (bottom < r.y + 17 && !(p.living && p.years === "")) return;
				const top = Math.max(sy(p.top) + 2, r.y + 2);
				const last = p.gen <= 2 ? Math.max(bottom - 16, top + 70) : bottom - 16;
				const words = p.name.replace(/\s*\(.*?\)\s*/g, " ").trim().split(/\s+/);
				const short = words.length > 2 ? `${words[0] ?? ""} ${words[words.length - 1] ?? ""}` : p.name;
				const detail = lv >= 3 ? p.detail : "";
				const tries = [
					[p.name, p.years],
					[short, p.years],
					[short, ""]
				];
				for (const [name, yrs] of p.name === short ? tries.filter((_, i) => i !== 1) : tries) {
					const yearsW = yrs === "" ? 0 : width(` ${yrs}`, 12, 500);
					const w = width(name, NAME_PX, 600) + yearsW + 4;
					const withDetail = detail === "" ? 0 : Math.min(width(detail, DETAIL_PX, 500), 420);
					const x = bx + 7 + Math.max(w, withDetail) <= W - 4 ? bx + 7 : bx - 7 - w >= r.x ? bx - 7 - w : yrs === "" ? Math.max(r.x, W - 4 - w) : -1;
					if (x < r.x) continue;
					for (let yy = top; yy < Math.max(top + 1, last); yy += 17) {
						const rect = {
							x,
							y: yy,
							w: Math.max(w, withDetail),
							h: detail === "" ? 17 : 32
						};
						const ok = !taken.some((q) => hits(q, rect));
						const nameOnly = {
							x,
							y: yy,
							w,
							h: 17
						};
						if (!ok && (detail === "" || taken.some((q) => hits(q, nameOnly)))) continue;
						const div = el("div", "ll-name");
						div.style.transform = `translate(${x}px, ${yy}px)`;
						div.dataset["id"] = p.id;
						div.append(el("span", "n", name));
						if (yrs !== "") div.append(el("span", "y", ` ${yrs}`));
						if (ok && detail !== "") {
							div.append(el("span", "d", detail));
							taken.push(rect);
						} else taken.push(nameOnly);
						if (name !== p.name || yrs !== p.years) div.title = p.years === "" ? p.name : `${p.name}, ${p.years}`;
						parts.push(div);
						return;
					}
				}
			};
			const nearest = data.people.filter((q) => q.gen <= 2);
			const headTop = sy(data.chartTop);
			if (headTop - r.y > 114) {
				let row = Math.max(r.y + 4, headTop - HEADER);
				for (const gen of [
					0,
					1,
					2
				]) {
					const rows = [];
					for (const p of nearest.filter((q) => q.gen === gen).sort((a, b) => a.x - b.x)) {
						const w = width(p.name, NAME_PX, 600) + (p.years === "" ? 0 : width(` ${p.years}`, 12, 500)) + 4;
						const x = Math.min(Math.max(sx(p.x) - w / 2, r.x + 2), W - w - 2);
						let i = rows.findIndex((spans) => spans.every((e, j) => j % 2 === 1 || x > (spans[j + 1] ?? 0) + 10 || x + w + 10 < e));
						if (i < 0) {
							rows.push([]);
							i = rows.length - 1;
						}
						const yy = row + i * 17;
						if (yy + 17 > headTop - 2) continue;
						rows[i]?.push(x, x + w);
						const div = el("div", "ll-name");
						div.style.transform = `translate(${x}px, ${yy}px)`;
						div.dataset["id"] = p.id;
						div.title = p.years === "" ? p.name : `${p.name}, ${p.years}`;
						div.append(el("span", "n", p.name));
						if (p.years !== "") div.append(el("span", "y", ` ${p.years}`));
						parts.push(div);
						taken.push({
							x,
							y: yy,
							w,
							h: 17
						});
						const bx = sx(p.x);
						if (bx >= r.x && bx <= W) lines.push(`<path class="head" d="M${Math.min(Math.max(bx, x + 4), x + w - 4)} ${yy + 16} L${bx} ${Math.max(sy(p.top), headTop)}"/>`);
					}
					row += Math.max(1, rows.length) * 17;
				}
			} else for (const p of visible.filter((q) => q.gen <= 2).sort((a, b) => a.gen - b.gen)) nameOf(p);
			let stubs = 0;
			const stubCap = lv >= 2 ? phone() ? 8 : 20 : phone() ? 4 : 10;
			for (const c of [...cutList].sort((a, b) => b.beyond - a.beyond)) {
				if (stubs >= stubCap) break;
				const child = byId.get(c.child);
				if (!child || !visible.includes(child)) continue;
				if (lv < 2 && c.beyond < 10) continue;
				const label = `+${c.beyond}`;
				const w = width(label, 12, 600) + 14;
				const at = place(sx(child.x) - w / 2 - 10, sy(child.bottom) + 14, w, 18, null);
				if (at === null) continue;
				taken.push(at);
				const b = el("button", "ll-stub", label);
				b.type = "button";
				b.dataset["cut"] = linkKey(c.child, c.role);
				b.title = cutText(c);
				b.style.transform = `translate(${at.x}px, ${at.y}px)`;
				parts.push(b);
				stubs++;
			}
			const colPx = data.column * base() * t.k * ax;
			const yearPx = data.yearUnit * base() * t.k * ay;
			const maxW = Math.min(240, Math.min(W, H) * .6 * .75);
			const grow = (min, room) => Math.round(Math.min(maxW, Math.max(min, room)));
			const faceW = grow(lv === 1 ? FACE_SMALL[0] : FACE_LARGE[0], Math.min(colPx * 4, yearPx * 30 * .75));
			const face = [faceW, Math.round(faceW * 4 / 3)];
			let faces = 0;
			for (const p of [...visible].filter((q) => q.portrait !== null).sort((a, b) => a.gen - b.gen)) {
				if (lv === 1 && faces >= 12) break;
				const pic = p.portrait;
				if (pic === null) continue;
				const adult = Math.min(p.from + 30, (p.from + p.to) / 2);
				const ax = sx(p.x);
				const lo = Math.max(sy(p.top), r.y) + face[1] / 2;
				const hi = Math.min(sy(p.bottom), r.y + r.h) - face[1] / 2;
				if (sx(p.x) < r.x - 4 || sx(p.x) > W + 4 || Math.min(sy(p.bottom), r.y + r.h) < Math.max(sy(p.top), r.y)) continue;
				const ay = hi < lo ? (Math.max(sy(p.top), r.y) + Math.min(sy(p.bottom), r.y + r.h)) / 2 : Math.min(Math.max(sy(yOfYear(adult)), lo), hi);
				const own = bars[visible.indexOf(p)] ?? null;
				const at = place(ax, ay, face[0], face[1], own);
				if (at === null) continue;
				taken.push({
					x: at.x - 3,
					y: at.y - 3,
					w: at.w + 6,
					h: at.h + 6
				});
				const div = el("button", "ll-face");
				div.type = "button";
				div.dataset["id"] = p.id;
				div.setAttribute("aria-label", p.name);
				div.style.transform = `translate(${at.x}px, ${at.y}px)`;
				div.append(portraitImg(pic, face[0], face[1]));
				parts.push(div);
				lines.push(`<path d="M${ax} ${ay} L${at.x < ax ? at.x + at.w : at.x} ${at.y + at.h / 2}"/>`);
				faces++;
			}
			for (const v of data.voyages) {
				const ax = sx(v.x);
				const ay = sy(v.y);
				if (ax < 0 || ax > W || ay < 0 || ay > H) continue;
				const title = `Sailed ${v.year}${v.ship === "" ? "" : ` · ${v.ship.replace(/^SS /, "")}`}`;
				const sub = lv >= 3 && v.route !== "" ? v.route : "";
				const textW = Math.max(width(title, 12, 600), width(sub, DETAIL_PX, 500)) + 8;
				const shipW = grow(SHIP[0], colPx * 3.5);
				const pic = v.picture !== null && (lv >= 2 || faces < 12) ? [shipW, Math.round(shipW * (SHIP[1] / SHIP[0]))] : null;
				if (pic === null && lv < 2) continue;
				const at = place(ax, ay, Math.max(pic?.[0] ?? 0, textW), (pic?.[1] ?? 0) + 18 + (sub === "" ? 0 : 15), null);
				if (at === null) continue;
				taken.push({
					x: at.x - 3,
					y: at.y - 3,
					w: at.w + 6,
					h: at.h + 6
				});
				const div = el("button", "ll-ship");
				div.type = "button";
				div.dataset["voyage"] = v.key;
				div.style.transform = `translate(${at.x}px, ${at.y}px)`;
				if (v.picture !== null && pic !== null) {
					const img = el("img", "");
					img.src = v.picture.file;
					img.alt = v.ship;
					img.style.width = `${pic[0]}px`;
					img.style.height = `${pic[1]}px`;
					div.append(img);
				}
				div.append(el("span", "ll-ship-title", title));
				if (sub !== "") div.append(el("span", "ll-ship-route", sub));
				parts.push(div);
				lines.push(`<path class="ship" d="M${ax} ${ay} L${at.x < ax ? at.x + at.w : at.x} ${at.y + Math.min(at.h / 2, 20)}"/>`);
			}
			if (lv >= 2) for (const f of data.places) {
				const ax = sx(f.x);
				const ay = sy(f.y);
				if (ax < r.x || ax > W || ay < r.y || ay > r.y + r.h) continue;
				const title = f.title;
				const pw = grow(PLACE[0], colPx * 3.5);
				const ph = Math.round(pw * (PLACE[1] / PLACE[0]));
				const at = place(ax, ay, Math.max(pw, Math.min(width(title, 12, 600) + 6, 150)), ph + 18, null);
				if (at === null) continue;
				taken.push({
					x: at.x - 3,
					y: at.y - 3,
					w: at.w + 6,
					h: at.h + 6
				});
				const div = el("button", "ll-ship ll-place");
				div.type = "button";
				div.dataset["place"] = f.key;
				div.style.transform = `translate(${at.x}px, ${at.y}px)`;
				const img = el("img", "");
				img.src = f.picture.file;
				img.alt = f.picture.title;
				img.style.width = `${pw}px`;
				img.style.height = `${ph}px`;
				div.append(img, el("span", "ll-ship-title", title));
				parts.push(div);
				lines.push(`<path d="M${ax} ${ay} L${at.x < ax ? at.x + Math.min(at.w, pw) : at.x} ${at.y + ph / 2}"/>`);
			}
			if (lv >= 2) for (const m of data.moments) {
				const ax0 = sx(m.x);
				const ay0 = sy(m.y);
				if (ax0 < r.x || ax0 > W || ay0 < r.y || ay0 > r.y + r.h) continue;
				const words = m.what === "" ? m.kind === "land" ? "Land" : "Military service" : m.what;
				const text = `${words.length > 44 ? `${words.slice(0, 42).trimEnd()}…` : words}, ${m.bound === null ? "" : `${m.bound} `}${m.year}`;
				const w = width(text, 11.5, 500) + 6;
				const at = {
					x: ax0 + 9,
					y: ay0 - 8,
					w,
					h: 16
				};
				if (at.x + w > W || taken.some((q) => hits(q, at))) continue;
				taken.push(at);
				const div = el("button", "ll-moment", text);
				div.type = "button";
				div.dataset["moment"] = m.key;
				div.title = words;
				div.style.transform = `translate(${at.x}px, ${at.y}px)`;
				parts.push(div);
			}
			const marked = highlighted === null ? void 0 : data.eras.find((q) => q.key === highlighted);
			if (marked !== void 0 && marked.to - marked.from <= 1) {
				const ids = new Set(marked.people.map((q) => q.id));
				const xs = visible.filter((p) => ids.has(p.id)).map((p) => sx(p.x));
				const yy = sy(yOfYear(marked.from + .5));
				if (xs.length > 0 && yy > r.y && yy < r.y + r.h) {
					const x0 = Math.max(r.x, Math.min(...xs) - 12);
					const x1 = Math.min(W, Math.max(...xs) + 12);
					lines.push(`<path class="marker" d="M${x0} ${yy} H${x1}"/>`);
					const label = `${marked.from} · ${marked.title}`;
					const lw = width(label, 12, 600) + 8;
					const at = {
						x: Math.min(x0, W - lw - 4),
						y: yy - 20,
						w: lw,
						h: 17
					};
					taken.push(at);
					const div = el("div", "ll-marker", label);
					div.dataset["era"] = marked.key;
					div.style.transform = `translate(${at.x}px, ${at.y}px)`;
					parts.push(div);
				}
			}
			if (lv >= 2) for (const e of data.eras) {
				if (e.kind !== "event" || e.x1 <= e.x0) continue;
				const yy = sy(yOfYear(e.from));
				const x0 = sx(e.x0);
				if (yy < r.y + 16 || yy > r.y + r.h - 4 || sx(e.x1) < r.x || x0 > W) continue;
				const text = `${e.short || e.title} ${e.from}`;
				const w = width(text, 11.5, 600) + 8;
				const rect = {
					x: Math.max(x0, r.x + 2),
					y: yy - 16,
					w,
					h: 15
				};
				if (taken.some((q) => hits(q, rect))) continue;
				taken.push(rect);
				const div = el("button", "ll-ev", text);
				div.type = "button";
				div.dataset["era"] = e.key;
				div.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
				parts.push(div);
			}
			{
				const budget = Math.min(phone() ? 16 : 36, Math.floor(r.w * r.h / 5120 / 3));
				const cells = /* @__PURE__ */ new Set();
				const cellOf = (p) => `${Math.floor(sx(p.x) / 160)},${Math.floor(Math.max(sy(p.top), r.y) / 32)}`;
				for (const n of parts) {
					const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(n.style.transform);
					if (n.classList.contains("ll-name") && m) cells.add(`${Math.floor(Number(m[1]) / 160)},${Math.floor(Number(m[2]) / 32)}`);
				}
				let used = parts.filter((n) => n.classList.contains("ll-name")).length;
				if (colPx < 40) for (const l of data.lines) {
					const members = visible.filter((q) => l.people.includes(q.id));
					if (members.length < 4) continue;
					const x0 = Math.max(sx(l.x0), r.x);
					const x1 = Math.min(sx(l.x1), W);
					const top = Math.max(Math.min(...members.map((q) => sy(q.top))), r.y);
					const bottom = Math.min(Math.max(...members.map((q) => sy(q.bottom))), r.y + r.h);
					const label = `${l.surname} line · ${l.people.length} people, ${l.from}–${l.to}`;
					const w = width(label, NAME_PX, 600) + 12;
					const cx = Math.min(Math.max((x0 + x1) / 2 - w / 2, r.x + 2), W - w - 2);
					for (const f of [
						.5,
						.3,
						.7,
						.15,
						.85
					]) {
						const rect = {
							x: cx,
							y: top + (bottom - top) * f - 10,
							w,
							h: 20
						};
						if (rect.y < r.y || rect.y + rect.h > r.y + r.h || taken.some((q) => hits(q, rect))) continue;
						const b = el("button", "ll-line-label", label);
						b.type = "button";
						b.dataset["line"] = l.key;
						b.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
						parts.push(b);
						taken.push({
							x: rect.x - 6,
							y: rect.y - 6,
							w: rect.w + 12,
							h: rect.h + 12
						});
						used++;
						for (const q of members) cells.add(cellOf(q));
						break;
					}
				}
				const linked = /* @__PURE__ */ new Set();
				for (const q of data.people) {
					if (q.father && (q.father.label === "proven" || q.father.label === "supported")) linked.add(q.father.id);
					if (q.mother && (q.mother.label === "proven" || q.mother.label === "supported")) linked.add(q.mother.id);
				}
				const score = (q) => (q.id === focus || tapped.has(q.id) ? -100 : 0) + q.gen * 2 - (q.portrait ? 3 : 0) - (linked.has(q.id) ? 1 : 0);
				const rest = visible.filter((q) => q.gen > 2 && (lv >= 2 || colPx >= 4)).sort((a, b) => score(a) - score(b) || b.to - b.from - (a.to - a.from));
				for (const p of rest) {
					if (used >= budget && p.id !== focus && !tapped.has(p.id)) break;
					const cell = cellOf(p);
					if (cells.has(cell) && p.id !== focus) continue;
					const before = parts.length;
					nameOf(p);
					if (parts.length > before) {
						used++;
						cells.add(cell);
					}
				}
			}
			over.replaceChildren(...parts, leaders);
			leaders.setAttribute("viewBox", `0 0 ${W} ${H}`);
			leaders.innerHTML = lines.join("");
			drawAxis(r);
			drawMini(r);
			cancelAnimationFrame(laterFrame);
			laterFrame = requestAnimationFrame(() => {
				drawRail(r, visible);
				drawUnder(r, lv);
			});
		};
		let laterFrame = 0;
		const drawUnder = (r, lv) => {
			const W = frameW;
			const out = [];
			const rows = [];
			for (const e of data.eras) {
				if (e.kind !== "era" || e.x1 <= e.x0) continue;
				const top = sy(yOfYear(e.to + 1));
				const bottom = sy(yOfYear(e.from));
				const x0 = Math.max(sx(e.x0), r.x);
				const x1 = Math.min(sx(e.x1), W);
				const y0 = Math.max(top, r.y);
				const y1 = Math.min(bottom, r.y + r.h);
				if (y1 - y0 < 16 || x1 - x0 < 80) continue;
				let yy = y0 + 2;
				while (rows.some(([a, b]) => yy < b && yy + 14 > a)) yy += 15;
				if (yy + 14 > y1) continue;
				rows.push([yy, yy + 14]);
				const div = el("div", "ll-wm", `${e.title} ${e.from}–${e.to}`);
				div.style.transform = `translate(${x0 + 4}px, ${yy}px)`;
				out.push(div);
			}
			const shownLines = [];
			for (const l of data.lines) {
				const x0 = Math.max(sx(l.x0), r.x);
				const x1 = Math.min(sx(l.x1), W);
				const top = Math.max(sy(yOfYear(l.to)), r.y);
				const bottom = Math.min(sy(yOfYear(l.from)), r.y + r.h);
				if (x1 - x0 < 24 || bottom - top < 60) continue;
				shownLines.push({
					l,
					x: (x0 + x1) / 2,
					w: x1 - x0
				});
				if (l.key !== lineOn) continue;
				const band = el("div", "ll-line-band on");
				band.style.cssText = `left:${x0}px;width:${x1 - x0}px;top:${top}px;height:${bottom - top}px`;
				out.push(band);
			}
			under?.replaceChildren(...out);
			if (heads) {
				const pick = phone() ? [...shownLines].sort((a, b) => b.w - a.w).slice(0, 3) : shownLines;
				const placed = [];
				const items = [];
				for (const { l, x } of pick.sort((a, b) => b.w - a.w)) {
					const w = width(l.surname, 12.5, 700) + 16;
					const left = Math.min(Math.max(x - w / 2, r.x), W - w);
					if (placed.some(([a, b]) => left < b + 4 && left + w > a - 4)) continue;
					placed.push([left, left + w]);
					const b = el("button", `ll-head${l.key === lineOn ? " on" : ""}`, l.surname);
					b.type = "button";
					b.dataset["line"] = l.key;
					b.style.left = `${left}px`;
					b.title = `The ${l.surname} line: ${l.people.length} ancestors over ${l.generations} generations`;
					items.push(b);
				}
				heads.replaceChildren(...items);
			}
		};
		const drawAxis = (r) => {
			if (!axis) return;
			const perYear = data.yearUnit * base() * t.k * ay;
			const step = [
				1,
				2,
				5,
				10,
				25,
				50,
				100,
				200
			].find((s) => s * perYear >= 44) ?? 200;
			const lo = Math.max(yearAt(r.y + r.h), data.bottom - step);
			const hi = Math.min(data.top, yearAt(r.y));
			const top = axis.offsetTop;
			const out = [];
			for (let yr = Math.ceil(lo / step) * step; yr <= hi; yr += step) {
				const tick = el("div", "ll-tick", String(yr));
				tick.style.transform = `translateY(${sy(yOfYear(yr)) - top}px)`;
				out.push(tick);
			}
			const tickYs = out.map((d) => Number(/translateY\((-?[\d.]+)px\)/.exec(d.style.transform)?.[1] ?? "NaN") + top);
			for (const e of data.eras) {
				if (e.kind !== "era") continue;
				for (const [yr, edge] of [[e.from, e.from], [e.to, e.to + 1]]) {
					const yy = sy(yOfYear(edge));
					if (yy < r.y + 8 || yy > r.y + r.h - 8) continue;
					if (tickYs.some((q) => Math.abs(q - yy) < 14)) continue;
					tickYs.push(yy);
					const tick = el("div", "ll-tick era-tick", String(yr));
					tick.style.transform = `translateY(${yy - top}px)`;
					tick.title = `${e.title} ${yr === e.from ? "begins" : "ends"}`;
					out.push(tick);
				}
			}
			axis.replaceChildren(...out);
		};
		const miniParts = [];
		const miniWindow = el("div", "ll-mini-window");
		const miniTrack = el("div", "ll-mini-track");
		const miniSpan = () => data.top - data.bottom;
		const miniAt = (year) => ((Math.min(Math.max(year, data.bottom), data.top) - data.bottom) / miniSpan()) ** 2;
		const miniYear = (f) => data.bottom + Math.sqrt(Math.min(1, Math.max(0, f))) * miniSpan();
		const buildMini = () => {
			if (!mini) return;
			for (const e of data.eras) {
				const seg = el("button", `ll-mini-seg ${e.kind === "era" && e.to > e.from ? "bar" : "tick"}`);
				seg.type = "button";
				seg.dataset["era"] = e.key;
				seg.title = `${e.title}, ${e.from === e.to ? e.from : `${e.from}–${e.to}`}`;
				seg.setAttribute("aria-label", seg.title);
				const label = el("span", "ll-mini-label", e.short === "" ? e.title : e.short);
				label.dataset["era"] = e.key;
				miniParts.push({
					era: e,
					seg,
					label
				});
			}
			const legend = el("div", "ll-mini-legend");
			legend.innerHTML = "<span><i class=\"k-bar\"></i>era</span><span><i class=\"k-tick\"></i>event</span><span><i class=\"k-box\"></i>in view</span>";
			miniTrack.replaceChildren(miniWindow, ...miniParts.flatMap((m) => [m.seg, m.label]));
			mini.replaceChildren(miniTrack, legend);
			const go = (clientX, clientY) => {
				const box = miniTrack.getBoundingClientRect();
				const f = phone() ? (clientX - box.left) / box.width : 1 - (clientY - box.top) / box.height;
				const year = miniYear(f);
				const r = inset();
				centre(dx(r.x + r.w / 2), yOfYear(year), t.k);
			};
			let down = null;
			miniTrack.addEventListener("pointerdown", (e) => {
				down = {
					x: e.clientX,
					y: e.clientY
				};
			});
			miniTrack.addEventListener("pointermove", (e) => {
				if (down === null) return;
				if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
				miniTrack.setPointerCapture(e.pointerId);
				go(e.clientX, e.clientY);
			});
			miniTrack.addEventListener("pointerup", (e) => {
				if (down !== null && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && e.target.closest("[data-era]") === null) go(e.clientX, e.clientY);
				down = null;
			});
		};
		const drawMini = (r) => {
			if (!mini) return;
			const horizontal = phone();
			const length = horizontal ? miniTrack.clientWidth : miniTrack.clientHeight;
			const pos = (year) => miniAt(year) * length;
			const sorted = [...miniParts].sort((a, b) => a.era.from - b.era.from || b.era.to - a.era.to);
			const order = [...sorted.filter((m) => m.seg.classList.contains("bar")), ...sorted.filter((m) => m.seg.classList.contains("tick"))].sort((a, b) => Number(b.seg.classList.contains("bar")) - Number(a.seg.classList.contains("bar")) || b.era.people.length - a.era.people.length);
			const used = [];
			for (const m of order) {
				const a = pos(m.era.from);
				const len = Math.max(pos(m.era.to + 1) - a, 0);
				const text = m.label.textContent ?? "";
				const size = horizontal ? width(text, 11, 600) : 13;
				const want = horizontal ? Math.min(Math.max(a + len / 2 - size / 2, 0), length - size) : length - a - len / 2 - 7;
				let row = -1;
				for (const rr of horizontal ? [0, 1] : [0]) if (!used.some(([u0, u1, ur]) => ur === rr && want < u1 + 6 && want + size > u0 - 6)) {
					row = rr;
					break;
				}
				if (row < 0) {
					m.seg.style.display = "none";
					m.label.style.display = "none";
					continue;
				}
				used.push([
					want,
					want + size,
					row
				]);
				if (horizontal) {
					m.seg.style.cssText = m.seg.classList.contains("bar") ? `left:${a}px;width:${Math.max(len, 6)}px;top:3px;height:8px` : `left:${a + len / 2 - 1}px;width:2px;top:0;height:14px`;
					m.label.style.cssText = `left:${want}px;top:${15 + row * 13}px`;
				} else {
					m.seg.style.cssText = m.seg.classList.contains("bar") ? `bottom:${a}px;height:${Math.max(len, 6)}px;left:3px;width:8px` : `bottom:${a + len / 2 - 1}px;height:2px;left:0;width:14px`;
					m.label.style.cssText = `top:${want}px;left:${16 + row * 0}px;max-width:70px;overflow:hidden;text-overflow:ellipsis`;
					if (row === 1) m.label.style.left = "16px";
				}
			}
			const lo = Math.max(data.bottom, yearAt(r.y + r.h));
			const hi = Math.min(data.top, yearAt(r.y));
			const a = pos(lo);
			const b = Math.max(pos(hi), a + 4);
			miniWindow.style.cssText = horizontal ? `left:${a}px;width:${b - a}px;top:0;bottom:0` : `bottom:${a}px;height:${b - a}px;left:0;right:0`;
		};
		const railLines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		railLines.setAttribute("class", "ll-rail-lines");
		const drawRail = (r, visible) => {
			if (!railList || !rail) return;
			const lo = yearAt(r.y + r.h);
			const hi = yearAt(r.y);
			const ids = new Set(visible.map((p) => p.id));
			const shown = data.eras.filter((e) => e.to >= lo && e.from <= hi && e.people.some((q) => ids.has(q.id))).sort((a, b) => b.to - a.to || b.from - a.from);
			const card = (e) => {
				const li = el("li", e.key === highlighted ? "on" : "");
				const b = el("button", "");
				b.type = "button";
				b.dataset["era"] = e.key;
				b.append(el("span", "yrs", e.from === e.to ? String(e.from) : `${e.from}–${e.to}`), el("span", "t", e.title));
				if (e.note !== "") b.append(el("span", "note", e.note));
				const link = whoWasThere(e, ids);
				if (link !== "") b.append(el("span", "who", link));
				li.append(b);
				return li;
			};
			const aligned = !phone() && !rail.classList.contains("closed") && !rail.classList.contains("list");
			rail.classList.toggle("aligned", aligned);
			if (!aligned) {
				const items = shown.map(card);
				if (items.length === 0) items.push(el("li", "none", "Nothing from the history list in these years."));
				railList.replaceChildren(...items);
				return;
			}
			const top0 = railList.getBoundingClientRect().top - frame.getBoundingClientRect().top;
			const height = railList.clientHeight;
			const want = (e) => sy(yOfYear((Math.min(e.to, hi) + Math.max(e.from, lo)) / 2)) - top0;
			const items = shown.map((e) => ({
				e,
				li: card(e),
				y: want(e),
				h: 0,
				reach: e.people.filter((q) => ids.has(q.id)).length
			}));
			railList.replaceChildren(...items.map((i) => i.li));
			for (const i of items) i.h = i.li.offsetHeight;
			const byReach = [...items].sort((a, b) => b.reach - a.reach);
			const kept = [];
			let used = 0;
			for (const i of byReach) {
				if (used + i.h + 6 > height - 30) continue;
				kept.push(i);
				used += i.h + 6;
			}
			kept.sort((a, b) => a.y - b.y);
			let next = 0;
			for (const i of kept) {
				i.y = Math.max(i.y - i.h / 2, next);
				next = i.y + i.h + 6;
			}
			let limit = height - (kept.length < items.length ? 34 : 4);
			for (const i of [...kept].reverse()) {
				i.y = Math.min(i.y, limit - i.h);
				limit = i.y - 6;
			}
			const lines = [];
			for (const i of kept) {
				i.li.style.cssText = `position:absolute;left:0;right:0;top:${i.y}px`;
				const yy = want(i.e);
				lines.push(`<path d="M0 ${yy + top0} C10 ${yy + top0} 6 ${i.y + 14 + top0} 14 ${i.y + 14 + top0}"/>`);
				const a = sy(yOfYear(Math.min(i.e.to + 1, hi))) - top0;
				const z = sy(yOfYear(Math.max(i.e.from, lo))) - top0;
				lines.push(`<path class="span" d="M3 ${a + top0} V${z + top0}"/>`);
			}
			const dropped = items.filter((i) => !kept.includes(i));
			for (const i of dropped) i.li.remove();
			if (dropped.length > 0) {
				const chip = el("li", "more");
				const b = el("button", "", `+${dropped.length} more`);
				b.type = "button";
				b.title = dropped.map((i) => i.e.title).join(", ");
				b.addEventListener("click", () => {
					rail.classList.add("list");
					schedule();
				});
				chip.append(b);
				chip.style.cssText = `position:absolute;left:0;bottom:2px`;
				railList.append(chip);
			}
			if (items.length === 0) railList.append(el("li", "none", "Nothing from the history list in these years."));
			railLines.setAttribute("viewBox", `0 0 16 ${frameH}`);
			railLines.innerHTML = lines.join("");
			if (railLines.parentElement !== rail) rail.append(railLines);
		};
		/** Marks an era, event or family line: its band pulses then holds, the people it reached
		* glow and the rest dim, until a tap elsewhere or Esc. */
		const setHighlight = (key, pulse) => {
			highlighted = key;
			lineOn = null;
			markPeople(key === null ? null : new Set(data.eras.find((q) => q.key === key)?.people.map((q) => q.id) ?? []));
			for (const e of svg.querySelectorAll("[data-era]")) {
				const on = e.dataset["era"] === key;
				e.classList.toggle("hl", on);
				e.classList.remove("pulse");
				if (on && pulse && !reduced) {
					e.getBoundingClientRect();
					e.classList.add("pulse");
				}
			}
			for (const m of miniParts) m.seg.classList.toggle("hl", m.era.key === key);
			saveHashSoon();
			schedule();
		};
		const markPeople = (ids) => {
			svg.classList.toggle("era-focus", ids !== null);
			for (const a of svg.querySelectorAll(".person")) a.classList.toggle("reached", ids?.has(a.dataset["id"] ?? "") === true);
		};
		const clearHighlight = () => {
			if (highlighted === null && lineOn === null) return;
			setHighlight(null, false);
		};
		/** Glides to an era or event: all of it in view, its years top to bottom and everyone it
		* reached side to side, with a little room round it; then marks it. A one-year event on one
		* person opens a readable stretch around them, not the deepest zoom. */
		const flyToEra = (e) => {
			const xs = e.people.map((q) => byId.get(q.id)?.x).filter((x) => x !== void 0);
			const half = data.column / 2;
			const [x0, x1] = xs.length > 0 ? [Math.min(...xs) - half, Math.max(...xs) + half] : e.x1 > e.x0 ? [e.x0, e.x1] : [dx(inset().x), dx(inset().x + inset().w)];
			const box = {
				x0,
				x1,
				y0: yOfYear(e.to + 1),
				y1: yOfYear(e.from)
			};
			const v = frameBox(inset(), box, base(), ax, ay, {
				w: data.column * 6,
				h: data.yearUnit * 12
			}, phone() ? .04 : .06, lowestZoom());
			glide(identity$2.translate(v.x, v.y).scale(v.k), ax, ay, () => setHighlight(e.key, true));
		};
		const flyToLine = (l) => {
			const r = inset();
			const k = Math.min(400, Math.max(lowestZoom(), Math.min(r.w * .9 / (base() * (l.x1 - l.x0) * ax), r.h * .9 / (base() * data.yearUnit * (l.to - l.from + 10) * ay))));
			glide(centred((l.x0 + l.x1) / 2, yOfYear((l.from + l.to) / 2), k), ax, ay, () => {
				setHighlight(null, false);
				lineOn = l.key;
				markPeople(new Set(l.people));
				schedule();
			});
		};
		/** "Ole and Kari Example were in Examplevik then": the family's link to an era or event,
		* from the people it reached (those in view when `ids` is given). */
		const whoWasThere = (e, ids) => {
			const here = e.people.filter((q) => ids === void 0 || ids.has(q.id));
			if (here.length === 0) return "";
			const byPlace = /* @__PURE__ */ new Map();
			for (const q of here) {
				const words = (byId.get(q.id)?.name ?? "").replace(/\s*\(.*?\)\s*/g, " ").replace(/\|.*?\|/g, "").trim().split(/\s+/);
				const short = words.length > 2 ? `${words[0] ?? ""} ${words[words.length - 1] ?? ""}` : words.join(" ");
				byPlace.set(q.place, [...byPlace.get(q.place) ?? [], short]);
			}
			const where = (place) => /^(United States|Netherlands|United Kingdom)$/.test(place) ? `the ${place}` : place;
			const names = (list) => list.length === 1 ? list[0] ?? "" : list.length === 2 ? `${list[0] ?? ""} and ${list[1] ?? ""}` : `${list[0] ?? ""}, ${list[1] ?? ""} and ${list.length - 2} more`;
			const groups = [...byPlace.entries()].sort((a, b) => b[1].length - a[1].length);
			const first = groups.slice(0, 2).map(([place, list]) => `${names(list)} ${list.length === 1 ? "was" : "were"} in ${where(place)}`);
			const more = groups.length > 2 ? `; others elsewhere` : "";
			return `${first.join("; ")}${more} then.`;
		};
		const showCard = (content, x, y) => {
			if (!card) return;
			const close = el("button", "ll-card-close", "×");
			close.type = "button";
			close.setAttribute("aria-label", "Close");
			close.addEventListener("click", () => hideCard());
			card.replaceChildren(close, ...content);
			card.hidden = false;
			const w = card.offsetWidth;
			const h = card.offsetHeight;
			card.style.left = `${Math.min(Math.max(8, x + 12), frame.clientWidth - w - 8)}px`;
			card.style.top = `${Math.min(Math.max(8, y + 12), frame.clientHeight - h - 8)}px`;
		};
		const hideCard = () => {
			if (card) card.hidden = true;
			if (focus !== null) {
				focus = null;
				saveHashSoon();
			}
		};
		const copyLink = () => {
			const b = el("button", "ll-link", "Copy link to this view");
			b.type = "button";
			b.addEventListener("click", () => {
				navigator.clipboard?.writeText(location.href).then(() => b.textContent = "Link copied", () => b.textContent = location.href);
			});
			return b;
		};
		const personCard = (p, x, y, note) => {
			focus = p.id;
			saveHashSoon();
			const parts = [];
			if (note !== void 0) parts.push(el("p", "ll-card-note", note));
			if (p.portrait !== null) {
				const b = el("button", "ll-card-face");
				b.type = "button";
				b.setAttribute("aria-label", `See the whole picture of ${p.name}`);
				b.append(portraitImg(p.portrait, 120, 160));
				b.addEventListener("click", () => photoBox(p));
				parts.push(b);
			}
			parts.push(el("h3", "", p.name));
			const line = [p.years, p.place].filter((s) => s !== "").join(", ");
			if (line !== "") parts.push(el("p", "", line));
			if (p.detail !== "") parts.push(el("p", "muted", p.detail));
			for (const a of p.again) {
				const b = el("button", "ll-go", `${a.rel === "father" ? "Father" : "Mother"}: ${a.name}, who is also an ancestor by another line, is drawn there. Show →`);
				b.type = "button";
				b.addEventListener("click", () => {
					const q = byId.get(a.id);
					if (q) {
						centre(q.x, (q.top + q.bottom) / 2, Math.max(t.k, 4));
						personCard(q, frame.clientWidth / 2, frame.clientHeight / 2);
					}
				});
				parts.push(b);
			}
			if (p.page !== "") {
				const a = el("a", "ll-open", `Open ${p.name.split(" ")[0] ?? ""}'s page →`);
				a.href = p.page;
				parts.push(a);
			}
			const only = el("div", "ll-only");
			for (const [rel, words] of [
				["anc", "Their ancestors"],
				["desc", "Their descendants"],
				["line", "Both"]
			]) {
				const on = scope !== null && scope.of === p.id && scope.rel === rel;
				const b = el("button", "", words);
				b.type = "button";
				b.setAttribute("aria-pressed", String(on));
				b.addEventListener("click", () => {
					hideCard();
					applyFilter(filter, on ? null : {
						of: p.id,
						rel
					});
				});
				only.append(b);
			}
			parts.push(el("p", "ll-only-label", "Show only"), only, copyLink());
			showCard(parts, x, y);
		};
		const LINK_WORDS = {
			proven: "a record names this parent",
			supported: "several records agree, though none names this parent outright",
			traditional: "family tradition or a published genealogy gives this parent; no record has been found",
			open: "this parent is not yet settled"
		};
		const voyageCard = (v, x, y) => {
			const parts = [el("h3", "", `Sailed ${v.year}${v.ship === "" ? "" : ` on the ${v.ship.replace(/^SS /, "").replace(/\s*\(\d{4}\)$/, "")}`}`)];
			if (v.route !== "") parts.push(el("p", "", v.route));
			parts.push(el("p", "", v.names));
			if (v.note !== "") parts.push(el("p", "muted", v.note));
			if (v.picture !== null) {
				const img = el("img", "ll-card-img");
				img.src = v.picture.file;
				img.alt = v.ship;
				parts.push(img);
				const credit = el("a", "muted", v.picture.credit);
				credit.href = v.picture.link;
				parts.push(credit);
			} else if (v.ship !== "") parts.push(el("p", "muted", "No picture of this ship has been found."));
			parts.push(el("p", "muted", "The bar's colour changes at the voyage, from the old country's to the new one's."));
			showCard(parts, x, y);
		};
		const placeCard = (f, x, y) => {
			const who = byId.get(f.person);
			const img = el("img", "ll-card-img");
			img.src = f.picture.file;
			img.alt = f.picture.title;
			const credit = el("a", "muted", f.picture.credit);
			credit.href = f.picture.link;
			const parts = [
				el("h3", "", f.title),
				el("p", "", f.note),
				img,
				el("p", "muted", f.picture.title),
				credit
			];
			if (who !== void 0 && who.page !== "") {
				const a = el("a", "ll-open", `Open ${who.name.split(" ")[0] ?? ""}'s page →`);
				a.href = who.page;
				parts.push(a);
			}
			showCard(parts, x, y);
		};
		const eraCard = (e, x, y) => {
			const places = [...new Set(e.people.map((q) => q.place))];
			const list = e.people.map((q) => byId.get(q.id)?.name ?? "").filter((x) => x !== "");
			const shown = list.slice(0, 8).join(", ") + (list.length > 8 ? ` and ${list.length - 8} more` : "");
			const why = `Reached ${e.people.length} ${e.people.length === 1 ? "ancestor" : "ancestors"} living in ${places.slice(0, 3).join(", ")}${places.length > 3 ? " and elsewhere" : ""} ${e.from === e.to ? `in ${e.from}` : `between ${e.from} and ${e.to}`}: ${shown}.`;
			const parts = [
				el("h3", "", e.title),
				el("p", "", e.from === e.to ? String(e.from) : `${e.from} to ${e.to}`),
				el("p", "", e.note),
				el("p", "ll-card-note", why)
			];
			if (e.kind === "era") parts.push(el("p", "muted", "The faint tint behind the bars covers the ancestors it reached."));
			const go = el("button", "ll-go", "Show it on the chart →");
			go.type = "button";
			go.addEventListener("click", () => {
				hideCard();
				flyToEra(e);
			});
			parts.push(go, copyLink());
			showCard(parts, x, y);
		};
		let filter = DEFAULT_FILTER;
		let drawnFilter = DEFAULT_FILTER;
		let scope = null;
		let drawnScope = null;
		/** Who the chart shows for a filter: the filter's people, narrowed to the chosen family. */
		const showing = (all, f, s) => narrow(all.people, all.root, shownBy(all.root, all.people, f), s);
		let cutList = [];
		let whole = null;
		const loadWhole = () => whole ??= fetch("lifelines-data.json").then((r) => r.ok ? r.json() : null).catch(() => null);
		let names = /* @__PURE__ */ new Map();
		const cutText = (c) => `${c.beyond} ${c.beyond === 1 ? "ancestor" : "ancestors"} beyond ${c.label === "open" ? "an" : "a"} ${c.label} link (${c.role === "f" ? "Father" : "Mother"}: ${names.get(c.parent) ?? "someone"})`;
		const filterName = (f) => {
			return `${PRESETS.find((q) => q.kept.length === f.kept.length && q.kept.every((l) => f.kept.includes(l)))?.name ?? "Custom"}${f.allow === null ? " + all" : f.allow > 0 ? ` + ${f.allow}` : ""}${f.links.length > 0 ? " ✎" : ""}`;
		};
		const applyFilter = async (next, nextScope = scope) => {
			const got = await loadWhole();
			if (got === null) return;
			const all = got.lifelines;
			if (names.size === 0) names = new Map(all.people.map((q) => [q.id, q.name]));
			const byFilter = shownBy(all.root, all.people, next);
			const shown = narrow(all.people, all.root, byFilter, nextScope);
			const active = nextScope !== null && byFilter.has(nextScope.of) ? nextScope : null;
			const newScope = !sameScope(nextScope, scope);
			filter = next;
			scope = nextScope;
			const family = active === null ? null : narrow(all.people, all.root, new Set(all.people.map((q) => q.id)), active);
			cutList = cuts(all.people, shown).filter((c) => family === null || family.has(c.parent));
			const btn = document.querySelector("[data-filter]");
			if (btn) btn.textContent = `${filterName(next)} ▾`;
			showChip(all, nextScope, active !== null);
			if (!sameFilter(next, drawnFilter) || !sameScope(active, drawnScope)) {
				drawnFilter = next;
				drawnScope = active;
				const W = frame.clientWidth;
				const H = frame.clientHeight;
				const before = new Map(data.people.map((q) => [q.id, sx(q.x)]));
				const rootX = byId.get(data.root);
				const keepX = rootX === void 0 ? W / 2 : sx(rootX.x);
				const midYear = yearAt(H / 2);
				const pxScale = t.k * base();
				const drawRoot = scopeRoot(all.root, active);
				let tree = filtered(all, shown);
				if (drawRoot !== all.root) {
					const gens = generationsFrom(tree.people, drawRoot);
					tree = {
						...tree,
						root: drawRoot,
						people: tree.people.map((q) => ({
							...q,
							generation: gens.get(q.id) ?? q.generation
						}))
					};
				}
				const d = draw(tree, got.style, svg.getAttributeNames().map((a) => `${a}="${svg.getAttribute(a) ?? ""}"`).join(" "));
				const box = document.createElement("div");
				box.innerHTML = d.svg;
				const fresh = box.querySelector("svg");
				const freshView = fresh?.querySelector("g.viewport");
				if (!fresh || !freshView || !d.web) return;
				svg.replaceWith(fresh);
				svg = fresh;
				view = freshView;
				data = d.web;
				byId = new Map(data.people.map((q) => [q.id, q]));
				const k = pxScale / base();
				const root = byId.get(data.root);
				t = identity$2.translate(keepX - k * ax * base() * (root?.x ?? data.width / 2), H / 2 - k * ay * base() * yOfYear(midYear)).scale(k);
				select_default(frame).property("__zoom", t);
				for (const l of layers()) l.style.transform = "";
				view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k * ax} ${t.k * ay})`);
				settled = {
					k: t.k,
					x: t.x,
					y: t.y,
					ax,
					ay
				};
				const unit = t.k * ax * base();
				for (const a of svg.querySelectorAll(".person[data-id]")) {
					const was = before.get(a.dataset["id"] ?? "");
					const p = byId.get(a.dataset["id"] ?? "");
					if (reduced || p === void 0) continue;
					if (was === void 0) a.style.opacity = "0";
					else {
						const shift = (was - sx(p.x)) / unit;
						if (Math.abs(shift) < .01) continue;
						a.style.transition = "none";
						a.style.transform = `translate(${shift}px, 0)`;
					}
				}
				requestAnimationFrame(() => requestAnimationFrame(() => {
					for (const a of svg.querySelectorAll(".person[data-id]")) {
						a.style.transition = "transform .45s ease, opacity .45s ease";
						a.style.transform = "";
						a.style.opacity = "";
					}
					window.setTimeout(() => {
						for (const a of svg.querySelectorAll(".person[style]")) a.removeAttribute("style");
					}, 500);
				}));
				const count = document.querySelector("#ll-title span");
				if (count) count.textContent = `${data.people.length} ${data.people.length === 1 ? "life" : "lives"}`;
				buildMini();
				if (newScope) moved = false;
				if (!moved) fit();
			}
			if (filterBox?.open) fillFilterBox();
			schedule();
			saveHashSoon();
		};
		const filterBox = document.querySelector(".ll-filter");
		const chip = document.querySelector(".ll-scope");
		const showChip = (all, s, active) => {
			if (!chip) return;
			chip.hidden = s === null;
			const text = chip.querySelector("span");
			if (s === null || !text) return;
			const name = names.get(s.of) ?? "someone";
			text.textContent = active ? `Showing ${scopeWords(s, name)}` : `${name} is hidden by this filter; showing everyone it shows`;
			chip.title = active ? `${showing(all, filter, s).size} lives` : "";
		};
		chip?.querySelector("[data-scope-clear]")?.addEventListener("click", () => void applyFilter(filter, null));
		const REL_HINT = {
			anc: "The person and everyone above them.",
			desc: "The person and the lines from them down to the start of the chart.",
			line: "Both: everyone above them and the lines down from them."
		};
		let pickRel = "desc";
		const family = filterBox?.querySelector(".ll-family");
		const who = family?.querySelector(".ll-who");
		const whoList = family?.querySelector(".ll-who-list");
		const relButtons = [...family?.querySelectorAll("[data-rel]") ?? []];
		const yearsOf = (q) => {
			const y = (e) => e === null ? "" : e.low === e.high ? String(e.low) : `c. ${Math.round((e.low + e.high) / 2)}`;
			const b = y(q.born);
			const d = y(q.died);
			return b === "" && d === "" ? "" : `${b}–${d}`;
		};
		const fillFamily = (all) => {
			if (!family || !who || !whoList) return;
			if (scope !== null) pickRel = scope.rel;
			for (const b of relButtons) b.setAttribute("aria-pressed", String(b.dataset["rel"] === pickRel));
			const hint = family.querySelector(".ll-rel-hint");
			if (hint) hint.textContent = REL_HINT[pickRel];
			const clear = family.querySelector("[data-scope-clear]");
			if (clear) clear.hidden = scope === null;
			if (scope !== null && document.activeElement !== who) who.value = names.get(scope.of) ?? "";
			whoList.replaceChildren();
			const q = who.value.trim().toLowerCase();
			if (q === "" || scope !== null && who.value === names.get(scope.of)) return;
			const words = q.split(/\s+/);
			const shown = shownBy(all.root, all.people, filter);
			const hits = all.people.filter((p) => shown.has(p.id) && !p.living).map((p) => ({
				p,
				name: p.name.toLowerCase()
			})).filter(({ name }) => words.every((w) => name.includes(w))).sort((a, b) => Number(!b.name.startsWith(words[0] ?? "")) - Number(!a.name.startsWith(words[0] ?? "")) || a.p.generation - b.p.generation).slice(0, 8);
			if (hits.length === 0) whoList.append(el("li", "muted", "No one by that name among the people shown."));
			for (const { p } of hits) {
				const li = el("li", "");
				const b = el("button", "", p.name);
				b.type = "button";
				const yrs = yearsOf(p);
				if (yrs !== "") b.append(el("span", "count", yrs));
				b.addEventListener("click", () => {
					who.value = p.name;
					applyFilter(filter, {
						of: p.id,
						rel: pickRel
					});
				});
				li.append(b);
				whoList.append(li);
			}
		};
		who?.addEventListener("input", () => void loadWhole().then((got) => got !== null && fillFamily(got.lifelines)));
		who?.addEventListener("keydown", (event) => {
			if (event.key !== "Enter") return;
			event.preventDefault();
			whoList?.querySelector("button")?.click();
		});
		for (const b of relButtons) b.addEventListener("click", () => {
			const rel = b.dataset["rel"];
			if (rel !== "anc" && rel !== "desc" && rel !== "line") return;
			pickRel = rel;
			if (scope !== null) applyFilter(filter, {
				...scope,
				rel
			});
			else loadWhole().then((got) => got !== null && fillFamily(got.lifelines));
		});
		family?.querySelector("[data-scope-clear]")?.addEventListener("click", () => {
			if (who) who.value = "";
			applyFilter(filter, null);
		});
		const fillFilterBox = () => {
			if (!filterBox) return;
			loadWhole().then((got) => {
				if (got === null) return;
				const all = got.lifelines;
				fillFamily(all);
				const count = (f) => showing(all, f, scope).size;
				const used = labelsUsed(all.people);
				const now = count(filter);
				const change = (f) => {
					const d = count(f) - now;
					return d === 0 ? "no change" : d > 0 ? `+${d}` : `−${-d}`;
				};
				const presets = filterBox.querySelector(".ll-presets");
				const labels = filterBox.querySelector(".ll-labels");
				const allow = filterBox.querySelector(".ll-allow");
				const list = filterBox.querySelector(".ll-cut-list");
				if (!presets || !labels || !allow || !list) return;
				presets.replaceChildren(...PRESETS.map((q) => {
					const b = el("button", "", `${q.name} · ${count({
						...filter,
						kept: q.kept
					})}`);
					b.type = "button";
					b.setAttribute("aria-pressed", String(q.kept.length === filter.kept.length && q.kept.every((l) => filter.kept.includes(l))));
					b.addEventListener("click", () => void applyFilter({
						...filter,
						kept: q.kept
					}));
					return b;
				}));
				labels.replaceChildren(...used.map((l) => {
					const on = filter.kept.includes(l);
					const next = on ? filter.kept.filter((q) => q !== l) : [...filter.kept, l];
					const row = el("label", "");
					const box = el("input", "");
					box.type = "checkbox";
					box.checked = on;
					box.addEventListener("change", () => void applyFilter({
						...filter,
						kept: next
					}));
					const links = all.people.filter((q) => q.father?.label === l).length + all.people.filter((q) => q.mother?.label === l).length;
					const delta = el("span", "count", change({
						...filter,
						kept: next
					}));
					delta.title = `${on ? "Unticking" : "Ticking"} it would show ${count({
						...filter,
						kept: next
					})} people (now ${now})`;
					row.append(box, el("span", "", `${LABEL_NAMES[l]} (${links} links)`), delta);
					return row;
				}));
				allow.replaceChildren(...[
					0,
					1,
					2,
					3,
					null
				].map((n) => {
					const row = el("label", "");
					const radio = el("input", "");
					radio.type = "radio";
					radio.name = "ll-allow";
					radio.checked = filter.allow === n;
					radio.addEventListener("change", () => void applyFilter({
						...filter,
						allow: n
					}));
					const delta = el("span", "count", filter.allow === n ? `${now} shown` : change({
						...filter,
						allow: n
					}));
					delta.title = `${count({
						...filter,
						allow: n
					})} people`;
					row.append(radio, el("span", "", n === null ? "All" : String(n)), delta);
					return row;
				}));
				const top = [...cutList].sort((a, b) => b.beyond - a.beyond).slice(0, 8);
				const items = [];
				if (filter.links.length > 0) {
					items.push(el("h3", "", "Links you allowed"));
					const ul = el("ul", "");
					for (const k of filter.links) {
						const [child = "", role = ""] = k.split(".");
						const li = el("li", "", `${names.get(child) ?? child}'s ${role === "f" ? "father" : "mother"} `);
						const b = el("button", "", "Remove");
						b.type = "button";
						b.addEventListener("click", () => void applyFilter({
							...filter,
							links: filter.links.filter((q) => q !== k)
						}));
						li.append(b);
						ul.append(li);
					}
					items.push(ul);
				}
				if (top.length > 0) {
					items.push(el("h3", "", "Biggest cut-off branches"));
					const ul = el("ul", "");
					for (const c of top) {
						const li = el("li", "", `+${c.beyond} beyond ${names.get(c.child) ?? c.child}'s ${c.label} link to ${c.role === "f" ? "father" : "mother"} ${names.get(c.parent) ?? ""} `);
						const b = el("button", "", "Allow this link");
						b.type = "button";
						b.addEventListener("click", () => void applyFilter({
							...filter,
							links: [...filter.links, linkKey(c.child, c.role)]
						}));
						li.append(b);
						ul.append(li);
					}
					items.push(ul);
				}
				list.replaceChildren(...items);
			});
		};
		document.querySelector("[data-filter]")?.addEventListener("click", () => {
			if (!filterBox) return;
			fillFilterBox();
			filterBox.showModal();
		});
		filterBox?.querySelector("[data-filter-close]")?.addEventListener("click", () => filterBox.close());
		const cutCard = (c, x, y) => {
			const b = el("button", "ll-allow-link", "Allow this link");
			b.type = "button";
			b.addEventListener("click", () => {
				hideCard();
				applyFilter({
					...filter,
					links: [...filter.links, linkKey(c.child, c.role)]
				});
			});
			const more = el("button", "ll-allow-link", "Change the filter");
			more.type = "button";
			more.addEventListener("click", () => {
				hideCard();
				fillFilterBox();
				filterBox?.showModal();
			});
			showCard([
				el("h3", "", `+${c.beyond} hidden`),
				el("p", "", `${cutText(c)}. The filter shows only ${filterName(filter)} links.`),
				b,
				more
			], x, y);
		};
		/** The whole picture, uncropped, over the chart. */
		const photoBox = (p) => {
			const box = document.querySelector(".ll-photo");
			if (!box || !p.portrait) return;
			const img = el("img", "");
			img.src = p.portrait.file;
			img.alt = p.name;
			const close = el("button", "ll-btn", "Close");
			close.type = "button";
			close.addEventListener("click", () => box.close());
			const parts = [img, el("p", "", `${p.name}${p.years === "" ? "" : `, ${p.years}`}`)];
			if (p.page !== "") {
				const a = el("a", "ll-open", `Where this picture comes from, on ${p.name.split(" ")[0] ?? ""}'s page →`);
				a.href = p.page;
				parts.push(a);
			}
			parts.push(close);
			box.replaceChildren(...parts);
			box.showModal();
		};
		const momentCard = (m, x, y) => {
			const p = byId.get(m.person);
			const first = p?.name.split(" ")[0] ?? "";
			const what = m.what !== "" ? m.what : m.kind === "land" ? "Land" : "Military service";
			const when = m.bound === null ? String(m.year) : `${m.bound} ${m.year}`;
			const sentence = m.kind === "land" ? `${first}'s land record, ${when}: ${what}${m.place === "" ? "" : `, ${m.place}`}.` : `${first} in military service, ${when}${m.place === "" ? "" : `, ${m.place}`}${m.what === "" ? "" : `: ${m.what}`}.`;
			const parts = [el("h3", "", m.kind === "land" ? "Land" : "Military service"), el("p", "", sentence)];
			if (m.note !== "") parts.push(el("p", "muted", m.note));
			if (m.source !== "") {
				const a = el("a", "ll-open", "Read the record →");
				a.href = m.source;
				parts.push(a);
			}
			if (p !== void 0 && p.page !== "") {
				const a = el("a", "ll-open", `Open ${first}'s page →`);
				a.href = p.page;
				parts.push(a);
			}
			showCard(parts, x, y);
		};
		const lineCard = (l, x, y) => {
			const go = el("button", "ll-go", "Show the whole line →");
			go.type = "button";
			go.addEventListener("click", () => {
				hideCard();
				flyToLine(l);
			});
			showCard([
				el("h3", "", `The ${l.surname} line`),
				el("p", "", `${l.people.length} ancestors over ${l.generations} generations, ${l.from} to ${l.to}, where the name ${l.surname} passed from father to child.`),
				go
			], x, y);
		};
		frame.addEventListener("click", (event) => {
			const target = event.target;
			const rect = frame.getBoundingClientRect();
			const x = event.clientX - rect.left;
			const y = event.clientY - rect.top;
			const withData = target.closest("[data-id],[data-voyage],[data-place],[data-era],[data-child],[data-moment],[data-line],[data-cut]");
			if (withData === null) {
				hideCard();
				clearHighlight();
				return;
			}
			const d = withData.dataset;
			if (d["cut"] !== void 0) {
				const c = cutList.find((q) => linkKey(q.child, q.role) === d["cut"]);
				if (c) cutCard(c, x, y);
				return;
			}
			if (d["moment"] !== void 0) {
				const m = data.moments.find((q) => q.key === d["moment"]);
				if (m) momentCard(m, x, y);
				return;
			}
			if (d["line"] !== void 0) {
				const l = data.lines.find((q) => q.key === d["line"]);
				if (l) lineCard(l, x, y);
				return;
			}
			if (d["voyage"] !== void 0) {
				const v = data.voyages.find((q) => q.key === d["voyage"]);
				if (v) voyageCard(v, x, y);
				return;
			}
			if (d["place"] !== void 0) {
				const f = data.places.find((q) => q.key === d["place"]);
				if (f) placeCard(f, x, y);
				return;
			}
			if (d["child"] !== void 0) {
				const child = byId.get(d["child"]);
				const parent = byId.get(d["parent"] ?? "");
				if (child && parent) showCard([el("h3", "", `${parent.name} → ${child.name}`), el("p", "", `A line joins a parent to their child's bar in the year the child was born. Here ${LINK_WORDS[d["label"] ?? "open"] ?? ""}.`)], x, y);
				return;
			}
			if (d["era"] !== void 0) {
				const e = data.eras.find((q) => q.key === d["era"]);
				if (e) eraCard(e, x, y);
				return;
			}
			const p = byId.get(d["id"] ?? "");
			if (!p) return;
			tapped.add(p.id);
			const est = target.closest("[data-est]")?.dataset["est"];
			if (est !== void 0) personCard(p, x, y, `Faded end: the ${est === "from" ? "birth" : "death"} year is estimated.`);
			else personCard(p, x, y);
		});
		rail?.addEventListener("click", (event) => {
			const key = event.target.closest("[data-era]")?.dataset["era"];
			const e = data.eras.find((q) => q.key === key);
			if (e !== void 0) flyToEra(e);
			const toggle = event.target.closest(".ll-rail-toggle");
			if (toggle) {
				rail.classList.remove("list");
				rail.classList.toggle("closed");
				toggle.setAttribute("aria-expanded", String(!rail.classList.contains("closed")));
				schedule();
			}
		});
		mini?.addEventListener("click", (event) => {
			const key = event.target.closest("[data-era]")?.dataset["era"];
			const e = data.eras.find((q) => q.key === key);
			if (e === void 0) return;
			const box = frame.getBoundingClientRect();
			flyToEra(e);
			eraCard(e, Math.min(event.clientX - box.left, frame.clientWidth - 330), 40);
		});
		document.querySelector(".ll-heads")?.addEventListener("click", (event) => {
			const key = event.target.closest("[data-line]")?.dataset["line"];
			const l = data.lines.find((q) => q.key === key);
			if (l !== void 0) flyToLine(l);
		});
		document.addEventListener("keydown", (e) => {
			if (e.key !== "Escape") return;
			hideCard();
			clearHighlight();
		});
		for (const b of document.querySelectorAll("[data-level]")) b.addEventListener("click", () => {
			const v = Number(b.dataset["level"]);
			if (!isLevel(v)) return;
			chosen = v;
			saveLevel(v);
			saveHashSoon();
			schedule();
		});
		document.querySelector("[data-fit]")?.addEventListener("click", fit);
		const modeButton = document.querySelector("[data-mode]");
		const MODES = {
			both: "↕↔ both",
			time: "↕ time",
			width: "↔ width"
		};
		modeButton?.addEventListener("click", () => {
			mode = mode === "both" ? "time" : mode === "time" ? "width" : "both";
			modeButton.textContent = MODES[mode];
			modeButton.setAttribute("aria-label", `Zoom stretches: ${mode}`);
		});
		for (const b of document.querySelectorAll("[data-zoom]")) b.addEventListener("click", () => {
			const ratio = b.dataset["zoom"] === "in" ? 1.6 : .625;
			const r = inset();
			if (mode === "both") glide(identity$2.translate(r.x + r.w / 2 - ratio * (r.x + r.w / 2 - t.x), r.y + r.h / 2 - ratio * (r.y + r.h / 2 - t.y)).scale(t.k * ratio));
			else stretch(mode, ratio, r.x + r.w / 2, r.y + r.h / 2);
		});
		document.querySelector("[data-home]")?.addEventListener("click", home);
		document.querySelector("[data-menu]")?.addEventListener("click", () => document.body.classList.toggle("show-header"));
		const key = document.querySelector(".ll-key");
		document.querySelector("[data-key]")?.addEventListener("click", () => key?.showModal());
		key?.querySelector("[data-close]")?.addEventListener("click", () => key.close());
		const full = document.querySelector("[data-full]");
		if (full) {
			if (typeof document.documentElement.requestFullscreen !== "function") full.hidden = true;
			full.addEventListener("click", () => {
				if (document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
				else document.documentElement.requestFullscreen().catch(() => full.hidden = true);
			});
		}
		window.addEventListener("hashchange", () => {
			applyHash();
		});
		new ResizeObserver(() => {
			frameW = frame.clientWidth;
			frameH = frame.clientHeight;
			schedule();
		}).observe(frame);
		buildMini();
		if (applyHash()) moved = true;
		else fit();
		schedule();
		window.setTimeout(() => void applyFilter(filter), 400);
	}
	/** The box of a portrait to show, in image pixels, at 3:4 around the head. */
	function cropBox(p) {
		const aspect = .75;
		const c = p.crop;
		let x = c === null ? 0 : c.x / 1e3 * p.width;
		let y = c === null ? 0 : c.y / 1e3 * p.height;
		let w = c === null ? p.width : c.w / 1e3 * p.width;
		let h = c === null ? p.height : c.h / 1e3 * p.height;
		const mx = x + w / 2;
		const my = y + h / 2;
		if (w / h > aspect) h = w / aspect;
		else w = h * aspect;
		if (w > p.width) {
			w = p.width;
			h = w / aspect;
		}
		if (h > p.height) {
			h = p.height;
			w = h * aspect;
		}
		x = Math.min(Math.max(mx - w / 2, 0), p.width - w);
		y = c === null ? 0 : Math.min(Math.max(my - h / 2, 0), p.height - h);
		return {
			x,
			y,
			w,
			h
		};
	}
	start();
})();
