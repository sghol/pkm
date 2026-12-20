// Table component
// represent a table with contents

import { icon } from "@app/icons.js";
import { getRandomId } from "@utils/random.js";
import "./Table.css";

// external
import Sortable from "sortablejs";

export function Table({
  columns,
  data,
  onRowClick,
  onSelectionChange,
  onAction,
  onReorder,
  initialSelectedIds = [],
  emptyMessage = "داده ای موجود نیست",
}) {
  let container = null;
  let currentData = data;
  let originalData = data;
  let selectedIds = new Set(initialSelectedIds.map((id) => String(id)));
  let isReorderMode = false;
  let sortableInstance = null;
  const tableId = getRandomId("table");

  function getSelectedRows() {
    return originalData.filter((row) => row.id && selectedIds.has(String(row.id)));
  }

  return {
    render() {
      return `
        <div id="${tableId}" class="table-container">
          <div class="table" style="--table-columns: ${gridTemplate(isReorderMode)}">
            <div class="table-head">
              <div class="table-row">${buildHeadCells()}</div>
            </div>
            <div class="table-body">${buildRows(currentData)}</div>
          </div>
        </div>
      `;
    },

    mount() {
      container = document.getElementById(tableId);
      const hasColumnClick = columns.some((col) => typeof col.onClick === "function");

      if ((onRowClick || hasColumnClick) && container) {
        container.addEventListener("click", handleRowClick);
      }

      if (onAction && container) {
        container.addEventListener("click", handleButtonClick);
      }

      container?.addEventListener("change", handleCheckboxChange);

      // 🌟 SYNC HORIZONTAL SCROLL: Keep header aligned with body
      const tableHead = container.querySelector(".table-head");
      const tableBody = container.querySelector(".table-body");
      
      tableBody?.addEventListener("scroll", () => {
        tableHead.scrollLeft = tableBody.scrollLeft;
      });

      // 🌟 INIT SORTABLE: Target .table-body directly
      if (tableBody && isReorderMode) {
        sortableInstance = Sortable.create(tableBody, {
          handle: ".drag-handle",
          animation: 150,
          ghostClass: "sortable-ghost",
          chosenClass: "sortable-chosen",
          onEnd: (evt) => {
            const oldIndex = evt.oldIndex;
            const newIndex = evt.newIndex;

            if (oldIndex !== newIndex) {
              const movedItem = currentData.splice(oldIndex, 1)[0];
              currentData.splice(newIndex, 0, movedItem);

              const originalIndex = originalData.findIndex((r) => String(r.id) === String(movedItem.id));
              if (originalIndex !== -1) {
                originalData.splice(originalIndex, 1);
                originalData.splice(newIndex, 0, movedItem);
              }

              if (onReorder) {
                onReorder(currentData, movedItem, oldIndex, newIndex);
              }
            }
          },
        });
      }

      this.update(currentData);
    },

    update(newData) {
      currentData = newData;
      if (!container) return;

      const tableBody = container.querySelector(".table-body");
      if (tableBody) {
        tableBody.innerHTML = buildRows(currentData);
      }

      const rowCheckboxes = container.querySelectorAll('input[name="rowCheck"]');
      let allChecked = rowCheckboxes.length > 0;
      
      rowCheckboxes.forEach((cb) => {
        const id = cb.dataset.id;
        if (id && selectedIds.has(id)) {
          cb.checked = true;
        } else {
          allChecked = false;
        }
      });

      const selectAll = container?.querySelector("#selectAll");
      if (selectAll) {
        selectAll.checked = allChecked;
      }
    },

    getSelected() { return getSelectedRows(); },
    getSelectedIds() { return this.getSelected().map((item) => item.id); },
    
    setSelectedIds(ids) {
      selectedIds = new Set(ids.map(String));
      this.update(currentData);
    },

    getData() { return originalData; },
    
    setData(data) {
      originalData = data;
      currentData = data;
      this.update(data);
    },

    add(row) {
      currentData.unshift(row);
      this.update(currentData);
    },

    updateById(ids, changes) {
      const idSet = new Set(ids.map(String));
      const applyChanges = (rows) =>
        rows.map((row) => (idSet.has(String(row.id)) ? { ...row, ...changes } : row));

      originalData = applyChanges(originalData);
      currentData = applyChanges(currentData);
      this.update(currentData);
    },

    deleteSelected() {
      const selectedRows = getSelectedRows();
      if (selectedRows.length === 0) return [];

      const ids = selectedRows.map((row) => row.id);
      originalData = originalData.filter((row) => !ids.includes(row.id));
      currentData = currentData.filter((row) => !ids.includes(row.id));
      selectedIds.clear();
      this.update(currentData);
      if (onSelectionChange) onSelectionChange([]);
      return selectedRows;
    },

    delete(index) {
      originalData.splice(index, 1);
      currentData = originalData;
      this.update(currentData);
    },

    clearSelection() {
      selectedIds.clear();
      this.update(currentData);
      if (onSelectionChange) onSelectionChange([]);
    },

    groupBy(key) {
      const getKey = typeof key === "function" ? key : (item) => item[key];
      const groups = new Map();
      for (const item of originalData) {
        const k = getKey(item);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(item);
      }
      return groups;
    },

    getContainer() { return container; },

    async toggleReorderMode() {
      isReorderMode = !isReorderMode;

      if (sortableInstance) {
        sortableInstance.destroy();
        sortableInstance = null;
      }

      if (container) {
        // 🌟 Update the CSS variable to add/remove the drag column track
        container.querySelector(".table").style.setProperty("--table-columns", gridTemplate(isReorderMode));

        const head = container.querySelector(".table-head .table-row");
        if (head) {
          const dragHeadCell = isReorderMode ? `<div class="table-cell drag-handle-col"></div>` : "";
          head.innerHTML = dragHeadCell + buildHeadCells();
        }

        this.update(currentData);

        const tableBody = container.querySelector(".table-body");
        if (tableBody && isReorderMode) {
          sortableInstance = Sortable.create(tableBody, {
            handle: ".drag-handle",
            animation: 150,
            ghostClass: "sortable-ghost",
            onEnd: (evt) => {
              const oldIndex = evt.oldIndex;
              const newIndex = evt.newIndex;
              if (oldIndex !== newIndex) {
                const movedItem = currentData.splice(oldIndex, 1)[0];
                currentData.splice(newIndex, 0, movedItem);
                const originalIndex = originalData.findIndex((r) => String(r.id) === String(movedItem.id));
                if (originalIndex !== -1) {
                  originalData.splice(originalIndex, 1);
                  originalData.splice(newIndex, 0, movedItem);
                }
                if (onReorder) onReorder(currentData, movedItem, oldIndex, newIndex);
              }
            },
          });
        }
      }
    },

    isReorderActive() { return isReorderMode; },

    cleanup() {
      if (sortableInstance) {
        sortableInstance.destroy();
        sortableInstance = null;
      }
      container?.removeEventListener("click", handleRowClick);
      container?.removeEventListener("change", handleCheckboxChange);
      container?.removeEventListener("click", handleButtonClick);
      selectedIds.clear();
      container = null;
    },
  };

  // 🌟 WIDTH LOGIC: Default is min 8rem, grows to fill space (1fr). 
  // If you pass width: "20rem", it locks at 20rem and clips overflow.
  // If you pass width: "minmax(20rem, 1fr)", it starts at 20rem but still grows.
  function gridTemplate(withDragColumn) {
    const base = columns.map((c) => c.width ?? "minmax(8rem, 1fr)").join(" ");
    return withDragColumn ? `2.5rem ${base}` : base;
  }

  function buildHeadCells() {
    return columns.map((col) => {
      const classHTML = col.columnStyle ? `class="table-cell ${col.columnStyle}"` : `class="table-cell"`;
      return `<div data-column-key="${col.key}" ${classHTML}>${col.label}</div>`;
    }).join("");
  }

  function buildRows(data) {
    if (!data || data.length === 0) {
      return `
        <div class="table-row">
          <div class="table-cell empty-state">${emptyMessage}</div>
        </div>
      `;
    }
    return data.map((row, index) => buildRow(row, index)).join("");
  }

  function buildRow(row, index) {
    const dataId = row.id ? `data-id="${row.id}"` : "";
    const isSelected = row.id && selectedIds.has(String(row.id));
    const selectedClass = isSelected ? "selected" : "";

    let dragHandleCell = "";
    if (isReorderMode) {
      dragHandleCell = `<div class="table-cell drag-handle-cell"><span class="drag-handle">${icon("arrowDownUp")}</span></div>`;
    }

    const cells = columns.map((col) => buildCell(col, row, index)).join("");
    return `<div class="table-row ${selectedClass}" data-index="${index}" ${dataId}>${dragHandleCell}${cells}</div>`;
  }

  function buildCell(col, row, index) {
    const value = col.apply ? col.apply(row[col.key], row, index) : (row[col.key] ?? "");
    const dataKey = `data-column-key="${col.key}"`;
    const dataLabel = `data-label="${col.labelText ?? col.label}"`;
    const classList = [col.columnStyle, col.cellStyle, col.hideLabel && "hide-label"].filter(Boolean).join(" ");
    const classHTML = classList ? `class="table-cell ${classList}"` : `class="table-cell"`;
    const styleHTML = col.style ? `style="${col.style}"` : "";

    return `<div ${dataKey} ${dataLabel} ${classHTML} ${styleHTML}>${value}</div>`;
  }

  function handleRowClick(e) {
    if (e.target.closest("button[data-action]") || e.target.closest('input[name="rowCheck"]')) return;

    const cell = e.target.closest(".table-cell[data-column-key]");
    const row = e.target.closest(".table-row[data-index]");
    if (!cell || !row) return;

    const column = columns.find((col) => col.key === cell.dataset.columnKey);
    const index = parseInt(row.dataset.index);
    const rowData = currentData[index];

    if (column?.onClick) {
      column.onClick(rowData, index, e);
      return;
    }
    if (column?.clickable === false) return;
    onRowClick?.(rowData, index, e);
  }

  function handleCheckboxChange(e) {
    const target = e.target;

    if (target.id === "selectAll") {
      const isChecked = target.checked;
      const rowCheckboxes = container.querySelectorAll('input[name="rowCheck"]');

      rowCheckboxes.forEach((cb) => {
        cb.checked = isChecked;
        const id = cb.dataset.id;
        if (id) isChecked ? selectedIds.add(id) : selectedIds.delete(id);
        
        const rowEl = cb.closest(".table-row");
        rowEl?.classList.toggle("selected", isChecked);
      });

      if (onSelectionChange) onSelectionChange(getSelectedRows());
      return;
    }

    if (target.name === "rowCheck") {
      const id = target.dataset.id;
      if (!id) return;

      target.checked ? selectedIds.add(id) : selectedIds.delete(id);
      
      const rowEl = target.closest(".table-row");
      rowEl?.classList.toggle("selected", target.checked);

      const selectAll = container.querySelector("#selectAll");
      if (selectAll && !target.checked) selectAll.checked = false;

      if (onSelectionChange) onSelectionChange(getSelectedRows());
    }
  }

  function handleButtonClick(e) {
    const button = e.target.closest("button[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const rowEl = button.closest(".table-row[data-index]");
    if (!rowEl) return;
    const index = parseInt(rowEl.dataset.index);
    const row = currentData[index];
    onAction(action, row, index, e);
  }
}
