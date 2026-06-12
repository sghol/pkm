
// Core
import { loadTemplate, loadCSS, unloadCSS } from "@utils/loader.js";
import { renderTemplate } from "@utils/template.js";
import { addEvent, removeEvent } from "@utils/events.js";
import { href } from "@router/navigation.js";

// Services
import { service } from "@utils/service.js";

// UI
import { toast } from "@ui/Toast/Toast.js";
import { Table } from "@ui/Table/Table.js";
import { Modal } from "@ui/Modal/Modal.js";

import { columns } from "./columns.js";

const basePath = "/src/pages/classroom/Detail";
const htmlPath = `${basePath}/Detail.html`;
const cssPath = `${basePath}/Detail.css`;

export function Detail({ id }) {
  let table = null;
  let enrolledStudents = [];
  let addStudentModal = null;
  let classroomId = id;
  let allStudents = [];
  let enrolledIds = [];

  return {
    async render() {
      const classroom = await service.classroom.get(id);
      const className = classroom.name;
      // student of the class
      enrolledStudents = await service.classroom.students(id);
      // all students of the school
      allStudents = await service.students.list();
      // extract id of the students that enrolled
      enrolledIds = new Set(enrolledStudents.map((s) => s.id));

      let template = await loadTemplate(htmlPath);
      table = Table({
        columns: columns,
        data: enrolledStudents,
        onRowClick: handleRowClick,
      });

      const tableHTML = await table.render();

      return renderTemplate(template, {
        className,
        tableHTML,
        classStdHref: href(`classrooms/${id}`),
        classCourseHref: href(`classrooms/${id}/courses`),
      });
    },

    mount() {
      loadCSS(cssPath);
      table.mount();
      const addStudentBtn = document.getElementById("addStudent");
      addEvent(addStudentBtn, "click", handleAssignStudent);

      // -----------------------
      // Search
      // -----------------------
      const searchInput = document.getElementById("panelSearchInput");
      addEvent(searchInput, "input", (e) => {
        const query = e.target.value.toLowerCase().trim();
        const matches = enrolledStudents.filter(
          (s) =>
            s.name.includes(query) ||
            s.username.includes(query) ||
            s.phone?.includes(query),
        );

        table.update(matches);
      });
    },

    cleanup() {
      unloadCSS(cssPath);
      table.cleanup();

      const addStudentBtn = document.getElementById("addStudent");
      if (addStudentBtn) {
        removeEvent(addStudentBtn, "click", handleAssignStudent);
      }
    },
  };
  function handleRowClick(row) {
    // TODO: nav to student edit or info page
    // navigate(href(`classrooms/${row.id}/edit`));
    console.log(row);
  }

  async function showAssignStudentModal() {
    // TODO: in schools we don't want allow students to enroll multiple classes but
    // in other type of tenant like academy we want it.

    // TODO: extract enroll student to another js file.
    //
    // available student for this class (student might enrolled to another class).
    const availableStudents = allStudents.filter(
      (s) => !enrolledIds.has(s.student_id),
    );

    // student table template
    let tableBody = await loadTemplate(`${basePath}/tableBody.html`);
    // build rows of the table body
    const rows = availableStudents
      .map((student) => {
        return renderTemplate(tableBody, {
          id: student.student_id,
          name: student.name,
          username: student.username,
        });
      })
      .join("");

    const studentTable = await loadTemplate(`${basePath}/table.html`);
    const content = renderTemplate(studentTable, { tableBody: rows });

    addStudentModal = Modal({
      title: "افزودن دانش اموز",
      content: content,
    });

    // Create temp container
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = await addStudentModal.render();

    // Append to body or app
    document.body.appendChild(tempDiv.firstElementChild);

    addStudentModal.mount();
    addStudentModal.open();

    // search
    const modal = document.getElementById("modal");
    const searchInput = modal.querySelector("#searchInput");
    const tBody = modal.querySelector("#tableBody");

    addEvent(searchInput, "input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = availableStudents.filter(
        (s) => s.name.includes(query) || s.username.includes(query),
      );

      // render table every time user search
      const filteredRows = filtered
        .map((s) => {
          return renderTemplate(tableBody, {
            id: s.student_id,
            name: s.name,
            username: s.username,
          });
        })
        .join("");
      tBody.innerHTML = filteredRows;
    });

    // Enroll checked students
    const assignBtn = modal.querySelector("#assignBtn");
    addEvent(assignBtn, "click", async (_e) => {
      const checkboxes = modal.querySelectorAll(
        'input[type="checkbox"]:checked',
      );
      const studentIds = Array.from(checkboxes).map((cb) => parseInt(cb.value));

      if (studentIds.length === 0) {
        toast.error("هیچ دانش اموزای انتخاب نشد.");
        return;
      }

      // Entroll student or students
      const payload = { student_ids: studentIds };
      try {
        await service.classroom.bulkenroll(classroomId, payload);
        toast.success("دانش آموز با موفقیت اضافه شد.");
        // TODO: refresh the table after student enrolling
      } catch (error) {
        toast.error("خطایی رخ داد.");
        console.error(error);
      }
    });
  } // end show modal

  function handleAssignStudent(_e) {
    showAssignStudentModal();
  }
}
