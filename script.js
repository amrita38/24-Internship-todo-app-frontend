// const task = [

//   {
//     date: "2026-06-26",
//     tasks: [
//       {
//         id: 1,
//         title: "Drink 2L water",
//         completed: false,
//       },
//       {
//         id: 2,
//         title: "Complete internship Task",
//         completed: false,
//       },
//       {
//         id: 3,
//         title: "Practice coding (HTML/CSS)",
//         completed: false,
//       },
//     ],
//   },
//   {
//     date: "2026-06-27",
//     tasks: [
//       {
//         id: 4,
//         title: "Start new projects + 3D website",
//         completed: false,
//       },
//       {
//         id: 5,
//         title: "Plan weekly schedule",
//         completed: false,
//       },
//       {
//         id: 6,
//         title: "Watch tutorial (JavaScript basics)",
//         completed: false,
//       },
//     ],
//   },
//   {
//     date: "2026-06-30",
//     tasks: [
//       {
//         id: 7,
//         title: "Build full Todo app (React)",
//         completed: false,
//       },
//     ],
//   },
//   {
//     date: "2026-07-15",
//     tasks: [
//       {
//         id: 8,
//         title: "Make own startup idea app",
//         completed: false,
//       },
//     ],
//   },
//   {
//     date: "2026-08-01",
//     tasks: [
//       {
//         id: 9,
//         title: "Complete task app",
//         completed: false,
//       },
//     ],
//   },
// ];

let task = [];

const addBtn = document.querySelector(".add-btn");
const taskInput = document.querySelector(".task-input");
const task_container = document.getElementById("task-container");

// console.log(addBtn);
// console.log(taskInput);
// console.log(task_container);

// task_container.innerHTML="<h1>hii</h1>"
// console.log(task_container.innerHTML);

const BASEURL = `http://localhost:3000`;

function getDate(date) {
  const inputDate = new Date(date);

  // Remove time part
  inputDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffInDays = (inputDate - today) / (1000 * 60 * 60 * 24);

  if (diffInDays === 0) {
    return "Today";
  } else if (diffInDays === 1) {
    return "Tomorrow";
  } else {
    return date;
  }
}

function addTask(day) {
  let taskhtml = `<h2 class="section-title">${getDate(day.date)}</h2>
   <div class="task-list">`;

  day.tasks.forEach((task) => {
    taskhtml += `
    <div class="task-item" id="${task.id}">
      <input type="checkbox" class="checkbox" />
      <span class="task-text">${task.title}</span>
    </div>
  `;
  });

  taskhtml += "</div>";
  return taskhtml;
}

function addtasktocontainer() {
  task_container.innerHTML = "";
  task.forEach((day) => {
    task_container.innerHTML += `<section class="task-section">
  ${addTask(day)}
   </section>`;
  });
}
async function fetchTodo() {
  const todo = await fetch(`${BASEURL}/getTodoByDate`);
  const finalTodo = await todo.json();
  console.log(finalTodo);
  task = finalTodo;
  addtasktocontainer();
  console.log(finalTodo);
}

fetchTodo();

addBtn.addEventListener("click", async () => {
  const title = document.getElementById("title").value;
  const description = document.getElementById("des").value;
  const dueDateRaw = document.getElementById("duedate").value;
  const dueDate = dueDateRaw ? new Date(dueDateRaw).toISOString() : null;
  const data = { title, description, category: "education", dueDate };

  const response = await fetch(`${BASEURL}/addTodo`, {
    method: "POST", // POST request
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();
  fetchTodo();

  console.log(result);
});
