(() => {
  const cpfInput = document.getElementById("cpf");

  // Máscara simples de CPF
  cpfInput.addEventListener("input", () => {
    let v = cpfInput.value.replace(/\D/g, "");
    v = v.slice(0, 11); // máximo 11 dígitos

    if (v.length >= 10)
      cpfInput.value = v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    else if (v.length >= 7)
      cpfInput.value = v.replace(/(\d{3})(\d{3})(\d{1,3})/, "$1.$2.$3");
    else if (v.length >= 4)
      cpfInput.value = v.replace(/(\d{3})(\d{1,3})/, "$1.$2");
    else
      cpfInput.value = v;
  });

  const form = document.getElementById("loanForm");
  const resultDiv = document.getElementById("result");
  const historyTable = document.querySelector("#historyTable tbody");

  function loadHistory() {
    const data = JSON.parse(localStorage.getItem("loanHistory") || "[]");
    historyTable.innerHTML = "";

    data.forEach((r, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.name}</td>
        <td>${r.cpf}</td>
        <td>R$ ${r.amount}</td>
        <td>${r.status}</td>
        <td><button class="btn-secondary" data-index="${i}">PDF</button></td>
      `;
      historyTable.appendChild(tr);
    });
  }

  function evaluateRequest(data) {
    if (data.docs !== "yes" || data.paid !== "yes")
      return { approved: false, reason: "Documentos ou pagamento faltando" };

    const score = Math.max(0, 100 - (data.amount / 1000) * 50) + Math.random() * 20;
    return { approved: score > 40, score };
  }

  async function generateContractPDF(record) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(14);
    doc.text("Contrato de Liberação de Crédito", 14, 20);

    doc.setFontSize(12);
    doc.text(`Nome: ${record.name}`, 14, 36);
    doc.text(`CPF: ${record.cpf}`, 14, 44);
    doc.text(`Valor: R$ ${record.amount}`, 14, 52);
    doc.text(`Status: ${record.status}`, 14, 60);
    doc.text(`Data: ${new Date(record.date).toLocaleString()}`, 14, 68);

    doc.text("Assinatura: ___________________________", 14, 92);

    doc.save(`contrato_${record.cpf}.pdf`);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const data = {
      name: document.getElementById("name").value.trim(),
      cpf: document.getElementById("cpf").value.trim(),
      amount: Number(document.getElementById("amount").value),
      paid: document.getElementById("paid").value,
      docs: document.getElementById("docs").value,
    };

    const evaluation = evaluateRequest(data);

    resultDiv.className = "result " + (evaluation.approved ? "approved" : "rejected");
    resultDiv.innerHTML = evaluation.approved
      ? `✔ APROVADO — Score: ${Math.round(evaluation.score)}`
      : `✘ REJEITADO — ${evaluation.reason}`;

    const record = {
      ...data,
      status: evaluation.approved ? "APROVADO" : "REPROVADO",
      date: new Date().toISOString(),
    };

    const history = JSON.parse(localStorage.getItem("loanHistory") || "[]");
    history.unshift(record);
    localStorage.setItem("loanHistory", JSON.stringify(history));

    loadHistory();

    if (evaluation.approved) generateContractPDF(record);
  });

  // tabela: gerar PDF
  historyTable.addEventListener("click", (e) => {
    if (e.target.dataset.index !== undefined) {
      const index = Number(e.target.dataset.index);
      const arr = JSON.parse(localStorage.getItem("loanHistory"));
      generateContractPDF(arr[index]);
    }
  });

  document.getElementById("clearStorage").addEventListener("click", () => {
    localStorage.removeItem("loanHistory");
    loadHistory();
  });

  loadHistory();
})();
