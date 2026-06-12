    async mount() {
      // attachCheckboxListeners();

      // ----------------------
      // Delete button handler
      // ----------------------
      // const deleteButton = document.getElementById("deleteButton");
      // addEvent(deleteButton, "click", async () => {
      //   const checkedBoxes = document.querySelectorAll(
      //     "input[name='rowCheck']:checked",
      //   );
      //   const idsToDelete = Array.from(checkedBoxes).map((cb) =>
      //     parseInt(cb.dataset.id),
      //   );
      //   if (idsToDelete.length === 0) return;
      //
      //   // delete the row from table
      //   currentData = currentData.filter(
      //     (row) => !idsToDelete.includes(row.id),
      //   );
      //
      //   // Re-attach checkbox listeners after table update
      //   attachCheckboxListeners();
      //
      //   // delete request
      //   await service.classroom.delete({ ids: idsToDelete });
      //
      //   // Hide footer and uncheck checkAll
      //   document.getElementById("contentFooter").classList.add("hidden");
      //   const checkAll = document.getElementById("checkAll");
      //   if (checkAll) checkAll.checked = false;
      // });

      // --------------------
      // Cancel button handler
      // --------------------
      // const cancelButton = document.getElementById("cancelButton");
      // addEvent(cancelButton, "click", () => {
      //   // Uncheck all checkboxes
      //   document
      //     .querySelectorAll("input[name='rowCheck']:checked")
      //     .forEach((cb) => {
      //       cb.checked = false;
      //     });
      //
      //   // Uncheck checkAll
      //   const checkAll = document.getElementById("checkAll");
      //   if (checkAll) checkAll.checked = false;
      //
      //   // Hide footer
      //   document.getElementById("contentFooter").classList.add("hidden");
      // });
    }





  // function handleCheckboxClick(e) {
  //   e.stopPropagation();
  //
  //   const checkAll = document.getElementById("checkAll");
  //   const rowCheckboxes = document.querySelectorAll("input[name='rowCheck']");
  //   const checkedCount = document.querySelectorAll(
  //     "input[name='rowCheck']:checked",
  //   ).length;
  //   const totalCount = rowCheckboxes.length;
  //
  //   // Update checkAll state based on individual checkboxes
  //   if (checkedCount === totalCount && totalCount > 0) {
  //     checkAll.checked = true;
  //   } else {
  //     checkAll.checked = false;
  //   }
  //
  //   // Show/hide footer
  //   const contentFooter = document.getElementById("contentFooter");
  //   if (checkedCount > 0) {
  //     contentFooter.classList.remove("hidden");
  //   } else {
  //     contentFooter.classList.add("hidden");
  //   }
  // }

  // function handleCheckAllClick(e) {
  //   e.stopPropagation();
  //
  //   const checkAll = document.getElementById("checkAll");
  //   const rowCheckboxes = document.querySelectorAll("input[name='rowCheck']");
  //   const contentFooter = document.getElementById("contentFooter");
  //
  //   // Check or uncheck all row checkboxes
  //   rowCheckboxes.forEach((cb) => {
  //     cb.checked = checkAll.checked;
  //   });
  //
  //   // Show/hide footer
  //   if (checkAll.checked && rowCheckboxes.length > 0) {
  //     contentFooter.classList.remove("hidden");
  //   } else {
  //     contentFooter.classList.add("hidden");
  //   }
  // }

  // function attachCheckboxListeners() {
  //   // Attach listeners to row checkboxes
  //   const rowCheckboxes = document.querySelectorAll("input[name='rowCheck']");
  //   rowCheckboxes.forEach((c) => {
  //     addEvent(c, "click", handleCheckboxClick);
  //   });
  //
  //   // Attach listener to checkAll
  //   const checkAll = document.getElementById("checkAll");
  //   if (checkAll) {
  //     addEvent(checkAll, "click", handleCheckAllClick);
  //   }
  // }
