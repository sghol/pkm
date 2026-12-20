

// Report sms sent status
// Getting information about every sms sent or not in the school.

// core
import { api } from "@api/fetch.js";
import { utcToPersianDate } from "@utils/date.js";
import { persianDateToUtc } from "@utils/date.js";

// components
import { Table } from "@components/Table/Table.js";
import { Button } from "@components/Button/Button.js";
import { ToolBar } from "@components/ToolBar/ToolBar.js";
import { Page } from "@components/Page/Page.js";
import { DatePicker } from "@components/DatePicker/DatePicker.js";
import { Search } from "@components/Search/Search.js";
import { Panel } from "@components/Panel/Panel.js";
import { Modal } from "@components/Modal/Modal.js";
import { List } from "@components/List/List.js";
import { toast } from "@components/Toast/Toast.js";

// self
import { smsTabBar } from "./SmsTabBar.js";

// const
import { getSmsDeliveryStatusLable } from "@const/magfa.js";

const columns = [
  {
    key: "selected",
    label:
      '<input type="checkbox" class="checkbox checkbox__input" id="selectAll">',
    labelText: "انتخاب",
    columnStyle: "w-8",
    apply: (_value, row) =>
      `<input type="checkbox" name="rowCheck" class="checkbox" data-id='${row.id}'>`,
  },
  {
    key: "row",
    label: "#",
    columnStyle: "w-8",
    apply: (_value, _row, index) => index + 1,
  },
  {
    key: "sender_fullname",
    label: "فرستنده",
  },
  {
    key: "user_fullname",
    label: "گیرنده",
  },
  {
    key: "phone",
    label: "ارسال شده به",
  },
  {
    key: "message",
    label: "متن ارسالی",
    apply: (value) => {
      const words = value.split(" ");
      return words.length > 5 ? words.slice(0, 5).join(" ") + "..." : value;
    },
  },
  {
    key: "created_at",
    label: "تاریخ ارسال",
    apply: (value) => utcToPersianDate(value),
  },
  {
    key: "parts",
    label: "پارت",
  },
  {
    key: "delivery_status",
    label: "وضعیت",
    apply: (value) => getSmsDeliveryStatusLable(value),
  },
];

import {
  RolesLabel,
  ReferenceTypeLabel,
  SmsDeliveryStatusLabel,
} from "@const/common.js";
import { smsErrorMsg } from "@const/magfa.js";

const keyName = {
  // user (reciver) data
  user_id: "شناسه دریافت‌کننده",
  user_role: "نقش دریافت‌کننده",
  user_fullname: "نام گیرنده",
  classroom_name: "نام کلاس",
  // Sender data
  sender_fullname: "نام فرستنده",
  sender_role: "نقش فرستنده",
  sender_user_id: "شناسه فرستنده",
  // tenenat data
  tenant_id: "شناسه مرکز",
  tenant_name: "نام مرکز",
  // reference data : table cause sms
  reference_id: "شناسه رخداد",
  reference_type: "نوع رخداد",
  // SMS record data
  id: "شناسه پیامک",
  message: "پیغام",
  phone: "شماره همراه",
  notification_date: "تاریخ رخداد",
  delivery_status: "وضعیت",
  // provider data
  parts: "پارت",
  provider_code: "کد خطا",
  provider_response: "پیغام خطا",
  retry_count: "تعداد تلاش",
  cost: "هزینه",
  // datetime
  created_at: "تاریخ ارسال",
  updated_at: "تاریخ بروزرسانی",
};

function createListData(row) {
  const normalizedData = [];
  Object.entries(row).forEach(([key, value]) => {
    const keyLabel = keyName[key] || key;
    let valueLabel = value;

    if (key === "user_role" || key == "sender_role") {
      valueLabel = RolesLabel[value] || value;
    }
    if (key === "reference_type") {
      valueLabel = ReferenceTypeLabel[value] || value;
    }
    if (key === "delivery_status") {
      valueLabel = SmsDeliveryStatusLabel[value] || value;
    }
    if (key === "provider_response") {
      valueLabel = smsErrorMsg(row.provider_code);
    }
    if (key === "notification_date") {
      valueLabel = utcToPersianDate(value);
    }
    if (["created_at", "updated_at", "deliverd_at"].includes(key)) {
      valueLabel = utcToPersianDate(value);
    }

    const normalized = { key: keyLabel, value: valueLabel };
    normalizedData.push(normalized);
  });

  return normalizedData;
}

export default function SmsReportListPage() {
  let response = null;
  let smsHistory = [];
  let table = null;
  let search = null;
  let datePicker = null;
  let toolbar = null;
  let detailButton = null;
  let deleteButton = null;
  const tabbar = smsTabBar();

  function handleDateChange(selectedDate) {
    if (!smsHistory?.length) return;

    const targetDate = persianDateToUtc(selectedDate, true);
    const allData = table.getData();

    // Filter rows where created_at matches the target date
    const filtered = allData.filter((item) => {
      const d = new Date(item.created_at);
      const itemDate = d.toISOString().split("T")[0]; // "2026-05-23"
      return itemDate === targetDate;
    });

    table.update(filtered);
  }

  async function handleDetail(row) {
    const list = List({
      data: createListData(row),
    });

    const listHTML = await list.render();

    list.mount();

    const panel = Panel({ title: "", content: listHTML });
    panel.mount();

    const modal = await Modal({
      title: "جزئیات ارسال پیامک",
      content: await panel.render(),
    });

    modal.open();
  }

  return {
    async render() {
      // TODO: parameter to include limit the result
      response = await api.get("/sms/history");
      if (!response.success) {
        console.error(response);
        toast.error("خطا در دریافت تاریخچه پیامکهای ارسال شده");
      }
      smsHistory = response.data;

      // sms history table
      table = Table({
        columns,
        data: smsHistory,
        onRowClick: handleDetail,
      });

      search = Search({
        table,
        params: [
          "full_name",
          "username",
          "phone",
          "user_fullname",
          "delivery_status",
        ],
      });

      datePicker = DatePicker({ onChange: handleDateChange });

      detailButton = Button({
        text: "مشاهده جزئیات",
        disabled: true,
      });

      deleteButton = Button({
        text: "حذف",
        variant: "danger",
        disabled: true,
      });

      toolbar = ToolBar({ items: [search, datePicker, detailButton, deleteButton] });

      const header = `${tabbar.render()}`;
      const main = `
        ${await toolbar.render()}
        ${table.render()}
      `;
      return Page({ header, main }).render();
    },

    mount() {
      table?.mount();
      search?.mount();
      toolbar?.mount();
    },

    cleanup() {
      search?.cleanup();
      table?.cleanup();
      toolbar?.cleanup();
    },
  };
}
