import React from "react";

export default function TableDisplay({ columns, data }) {
  if (!columns || !data || data.length === 0) return null;
  return (
    <div className="overflow-x-auto my-2">
      <table className="min-w-full border border-neutral-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-900">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="px-3 py-2 border-b border-neutral-300 dark:border-neutral-700 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 bg-neutral-100 dark:bg-neutral-800"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={i}
              className="hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              {columns.map((col) => (
                <td
                  key={col}
                  className="px-3 py-2 border-b border-neutral-200 dark:border-neutral-800 text-sm text-gray-900 dark:text-gray-100"
                >
                  {row[col] !== undefined ? String(row[col]) : ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
