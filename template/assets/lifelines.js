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
	function constant_default$1(x) {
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
		if (typeof value !== "function") value = constant_default$1(value);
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
		if (!compare) compare = ascending;
		function compareNode(a, b) {
			return a && b ? compare(a.__data__, b.__data__) : !a - !b;
		}
		for (var groups = this._groups, m = groups.length, sortgroups = new Array(m), j = 0; j < m; ++j) {
			for (var group = groups[j], n = group.length, sortgroup = sortgroups[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group[i]) sortgroup[i] = node;
			sortgroup.sort(compareNode);
		}
		return new Selection$1(sortgroups, this._parents).order();
	}
	function ascending(a, b) {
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
	function linear(a, d) {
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
		return d ? linear(a, d > 180 || d < -180 ? d - 360 * Math.round(d / 360) : d) : constant(isNaN(a) ? b : a);
	}
	function gamma(y) {
		return (y = +y) === 1 ? nogamma : function(a, b) {
			return b - a ? exponential(a, b, y) : constant(isNaN(a) ? b : a);
		};
	}
	function nogamma(a, b) {
		var d = b - a;
		return d ? linear(a, d) : constant(isNaN(a) ? b : a);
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
	function number(a, b) {
		return a = +a, b = +b, function(t) {
			return a * (1 - t) + b * t;
		};
	}
	var reA = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
	var reB = new RegExp(reA.source, "g");
	function zero(b) {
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
					x: number(am, bm)
				});
			}
			bi = reB.lastIndex;
		}
		if (bi < b.length) {
			bs = b.slice(bi);
			if (s[i]) s[i] += bs;
			else s[++i] = bs;
		}
		return s.length < 2 ? q[0] ? one(q[0].x) : zero(b) : (b = q.length, function(t) {
			for (var i = 0, o; i < b; ++i) s[(o = q[i]).i] = o.x(t);
			return s.join("");
		});
	}
	var degrees = 180 / Math.PI;
	var identity$1 = {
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
		return m.isIdentity ? identity$1 : decompose(m.a, m.b, m.c, m.d, m.e, m.f);
	}
	function parseSvg(value) {
		if (value == null) return identity$1;
		if (!svgNode) svgNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
		svgNode.setAttribute("transform", value);
		if (!(value = svgNode.transform.baseVal.consolidate())) return identity$1;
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
					x: number(xa, xb)
				}, {
					i: i - 2,
					x: number(ya, yb)
				});
			} else if (xb || yb) s.push("translate(" + xb + pxComma + yb + pxParen);
		}
		function rotate(a, b, s, q) {
			if (a !== b) {
				if (a - b > 180) b += 360;
				else if (b - a > 180) a += 360;
				q.push({
					i: s.push(pop(s) + "rotate(", null, degParen) - 2,
					x: number(a, b)
				});
			} else if (b) s.push(pop(s) + "rotate(" + b + degParen);
		}
		function skewX(a, b, s, q) {
			if (a !== b) q.push({
				i: s.push(pop(s) + "skewX(", null, degParen) - 2,
				x: number(a, b)
			});
			else if (b) s.push(pop(s) + "skewX(" + b + degParen);
		}
		function scale(xa, ya, xb, yb, s, q) {
			if (xa !== xb || ya !== yb) {
				var i = s.push(pop(s) + "scale(", null, ",", null, ")");
				q.push({
					i: i - 4,
					x: number(xa, xb)
				}, {
					i: i - 2,
					x: number(ya, yb)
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
	var exponent = 3;
	(function custom(e) {
		e = +e;
		function polyIn(t) {
			return Math.pow(t, e);
		}
		polyIn.exponent = custom;
		return polyIn;
	})(exponent);
	(function custom(e) {
		e = +e;
		function polyOut(t) {
			return 1 - Math.pow(1 - t, e);
		}
		polyOut.exponent = custom;
		return polyOut;
	})(exponent);
	(function custom(e) {
		e = +e;
		function polyInOut(t) {
			return ((t *= 2) <= 1 ? Math.pow(t, e) : 2 - Math.pow(2 - t, e)) / 2;
		}
		polyInOut.exponent = custom;
		return polyInOut;
	})(exponent);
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
	var tau = 2 * Math.PI;
	var amplitude = 1;
	var period = .3;
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
		function elasticIn(t) {
			return a * tpmt(- --t) * Math.sin((s - t) / p);
		}
		elasticIn.amplitude = function(a) {
			return custom(a, p * tau);
		};
		elasticIn.period = function(p) {
			return custom(a, p);
		};
		return elasticIn;
	})(amplitude, period);
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
		function elasticOut(t) {
			return 1 - a * tpmt(t = +t) * Math.sin((t + s) / p);
		}
		elasticOut.amplitude = function(a) {
			return custom(a, p * tau);
		};
		elasticOut.period = function(p) {
			return custom(a, p);
		};
		return elasticOut;
	})(amplitude, period);
	(function custom(a, p) {
		var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
		function elasticInOut(t) {
			return ((t = t * 2 - 1) < 0 ? a * tpmt(-t) * Math.sin((s - t) / p) : 2 - a * tpmt(t) * Math.sin((s + t) / p)) / 2;
		}
		elasticInOut.amplitude = function(a) {
			return custom(a, p * tau);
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
		return (typeof b === "number" ? number : b instanceof color ? rgb : (c = color(b)) ? (b = c, rgb) : string)(a, b);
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
	var constant_default = (x) => () => x;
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
	var identity = new Transform(1, 0, 0);
	transform.prototype = Transform.prototype;
	function transform(node) {
		while (!node.__zoom) if (!(node = node.parentNode)) return identity;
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
		return this.__zoom || identity;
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
				return constrain(identity.translate(p0[0], p0[1]).scale(t.k).translate(typeof x === "function" ? -x.apply(this, arguments) : -x, typeof y === "function" ? -y.apply(this, arguments) : -y), e, translateExtent);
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
			return arguments.length ? (wheelDelta = typeof _ === "function" ? _ : constant_default(+_), zoom$1) : wheelDelta;
		};
		zoom$1.filter = function(_) {
			return arguments.length ? (filter = typeof _ === "function" ? _ : constant_default(!!_), zoom$1) : filter;
		};
		zoom$1.touchable = function(_) {
			return arguments.length ? (touchable = typeof _ === "function" ? _ : constant_default(!!_), zoom$1) : touchable;
		};
		zoom$1.extent = function(_) {
			return arguments.length ? (extent = typeof _ === "function" ? _ : constant_default([[+_[0][0], +_[0][1]], [+_[1][0], +_[1][1]]]), zoom$1) : extent;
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
		const svg = frame?.querySelector("svg.ll");
		const view = svg?.querySelector("g.viewport");
		const over = frame?.querySelector(".ll-over");
		const json = document.getElementById("ll-data")?.textContent;
		if (!frame || !svg || !view || !over || json === void 0 || json === null) return;
		const data = JSON.parse(json);
		const byId = new Map(data.people.map((p) => [p.id, p]));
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
		let t = identity;
		let focus = null;
		let highlighted = null;
		let lineOn = null;
		let ax = 1;
		let ay = 1;
		let mode = "both";
		const ASPECT = [.25, 8];
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		/** Screen pixels per drawing unit at zoom 1: the drawing's width fitted to the frame's. */
		const base = () => frame.clientWidth / data.width;
		const phone = () => frame.clientWidth < 700;
		/** The part of the frame not under the pinned axis, timeline and rail. */
		const inset = () => {
			const w = frame.clientWidth;
			const h = frame.clientHeight;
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
		const paint = () => {
			view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k * ax} ${t.k * ay})`);
			schedule();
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
				t = identity.translate(t.x, py - r * (py - t.y)).scale(t.k);
			} else {
				const before = ax;
				ax *= ratio;
				const ratioNow = ay / ax;
				if (ratioNow < ASPECT[0] || ratioNow > ASPECT[1]) ax = ay / Math.min(ASPECT[1], Math.max(ASPECT[0], ratioNow));
				const r = ax / before;
				t = identity.translate(px - r * (px - t.x), t.y).scale(t.k);
			}
			select_default(frame).property("__zoom", t);
			paint();
		};
		const behaviour = zoom_default().scaleExtent([.6, 400]).filter((e) => {
			if (e instanceof WheelEvent && (e.shiftKey || e.altKey)) return false;
			return (!(e instanceof MouseEvent) || e.button === 0) && !(e instanceof MouseEvent && e.ctrlKey && e.type !== "wheel");
		}).on("zoom", (event) => {
			const next = event.transform;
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
				selection.call(behaviour.transform, identity.translate(from.x + (target.x - from.x) * u, from.y + (target.y - from.y) * u).scale(k));
				if (u < 1) flight = requestAnimationFrame(step);
				else then?.();
			};
			flight = requestAnimationFrame(step);
		};
		/** Moves the view so drawing point (x, y) is at the middle of the free part, at zoom k. */
		const centred = (x, y, k, kx = ax, ky = ay) => {
			const r = inset();
			const b = base();
			return identity.translate(r.x + r.w / 2 - k * kx * b * x, r.y + r.h / 2 - k * ky * b * y).scale(k);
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
			const k = Math.max(.6, Math.min((r.h - HEADER - 8) / (base() * (lowest + 10 - data.chartTop)), 400));
			const centreX = byId.get(data.root)?.x ?? data.width / 2;
			ax = 1;
			ay = 1;
			selection.call(behaviour.transform, identity.translate(r.x + r.w / 2 - k * base() * centreX, r.y + HEADER + 6 - k * base() * data.chartTop).scale(k));
		};
		const fit = () => {
			const r = inset();
			const k = Math.min(r.w / (base() * data.width), r.h / (base() * data.height));
			ax = 1;
			ay = 1;
			selection.call(behaviour.transform, identity.translate(r.x, r.y).scale(k));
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
			const z = num("z", .6, 400);
			ax = num("sx", .05, 20) ?? 1;
			ay = num("sy", .05, 20) ?? 1;
			clampAspect();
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
			const lv = level();
			svg.dataset["lod"] = String(lv);
			svg.setAttribute("viewBox", `0 0 ${data.width} ${frame.clientHeight / base()}`);
			svg.style.setProperty("--ll-px", String(base() * t.k));
			for (const b of document.querySelectorAll("[data-level]")) b.setAttribute("aria-pressed", String(Number(b.dataset["level"]) === chosen));
			const r = inset();
			const W = frame.clientWidth;
			const H = frame.clientHeight;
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
				const text = `${words.length > 44 ? `${words.slice(0, 42).trimEnd()}…` : words}, ${m.year}`;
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
			{
				const col = data.column * base() * t.k * ax;
				const rest = [...visible].filter((q) => q.gen > 2 && (lv >= 2 || col >= 4)).sort((a, b) => a.gen - b.gen || b.to - b.from - (a.to - a.from));
				for (const p of rest.slice(0, 700)) nameOf(p);
			}
			over.replaceChildren(...parts, leaders);
			leaders.setAttribute("viewBox", `0 0 ${W} ${H}`);
			leaders.innerHTML = lines.join("");
			drawAxis(r);
			drawMini(r);
			drawRail(r, visible);
			drawUnder(r, lv);
		};
		const drawUnder = (r, lv) => {
			const W = frame.clientWidth;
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
				if (y1 - y0 < 22 || x1 - x0 < 80) continue;
				let yy = y0 + 4;
				while (rows.some(([a, b]) => yy < b && yy + 26 > a)) yy += 28;
				if (yy + 24 > y1) continue;
				rows.push([yy, yy + 26]);
				const text = `${e.title.toUpperCase()}  ${e.from}–${String(e.to).slice(-2)}`;
				const tw = width(text, 20, 700) * 1.25 + 40;
				for (let x = x0 + 8; x + Math.min(tw, x1 - x0) <= x1 + 1; x += Math.max(tw + 120, W * .8)) {
					const div = el("div", "ll-wm", text);
					div.style.transform = `translate(${x}px, ${yy}px)`;
					out.push(div);
				}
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
				const div = el("div", `ll-line-wm${l.key === lineOn ? " on" : ""}`, l.surname.toUpperCase());
				div.style.transform = `translate(${(x0 + x1) / 2}px, ${(top + bottom) / 2}px) translate(-50%, -50%) rotate(-90deg)`;
				div.style.fontSize = `${Math.min(64, Math.max(18, (x1 - x0) * .5))}px`;
				out.push(div);
				const band = el("div", `ll-line-band${l.key === lineOn ? " on" : ""}`);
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
			railLines.setAttribute("viewBox", `0 0 16 ${frame.clientHeight}`);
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
		/** Glides to an era or event: its years framed top to bottom, centred on the ancestors it
		* reached, close enough to read their names; then marks it. */
		const flyToEra = (e) => {
			const r = inset();
			const xs = e.people.map((q) => byId.get(q.id)).filter((q) => q !== void 0).map((q) => q.x).sort((a, b) => a - b);
			const midX = xs.length === 0 ? dx(r.x + r.w / 2) : xs[Math.floor(xs.length / 2)] ?? 0;
			const years = Math.max(e.to - e.from + 1, 12);
			const kYears = r.h * .6 / (base() * data.yearUnit * years * ay);
			const kRead = 14 / (data.column * base() * ax);
			const k = Math.min(400, Math.max(.6, Math.min(kYears, Math.max(kRead, kYears * .25))));
			glide(centred(midX, yOfYear((e.from + e.to + 1) / 2), Math.max(k, kRead)), ax, ay, () => setHighlight(e.key, true));
		};
		const flyToLine = (l) => {
			const r = inset();
			const k = Math.min(400, Math.max(.6, Math.min(r.w * .9 / (base() * (l.x1 - l.x0) * ax), r.h * .9 / (base() * data.yearUnit * (l.to - l.from + 10) * ay))));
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
			parts.push(copyLink());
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
			const parts = [
				el("h3", "", e.title),
				el("p", "", e.from === e.to ? String(e.from) : `${e.from} to ${e.to}`),
				el("p", "", e.note),
				el("p", "ll-card-note", whoWasThere(e))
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
			const sentence = m.kind === "land" ? `${first}'s land record, ${m.year}: ${what}${m.place === "" ? "" : `, ${m.place}`}.` : `${first} in military service, ${m.year}${m.place === "" ? "" : `, ${m.place}`}${m.what === "" ? "" : `: ${m.what}`}.`;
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
			const withData = target.closest("[data-id],[data-voyage],[data-place],[data-era],[data-child],[data-moment],[data-line]");
			if (withData === null) {
				hideCard();
				clearHighlight();
				return;
			}
			const d = withData.dataset;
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
			if (mode === "both") glide(identity.translate(r.x + r.w / 2 - ratio * (r.x + r.w / 2 - t.x), r.y + r.h / 2 - ratio * (r.y + r.h / 2 - t.y)).scale(t.k * ratio));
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
		window.addEventListener("resize", schedule);
		buildMini();
		if (!applyHash()) home();
		schedule();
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
