import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import fuente from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";
import { compartirNativo, ES_NATIVA } from "./plataforma.js";

// Este módulo y la fuente se descargan únicamente al pedir el informe.
export async function generarPdf(secciones, x, lang) {
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString(lang,{day:"2-digit",month:"long",year:"numeric"});
  const doc = new jsPDF({unit:"pt",format:"a4",compress:true,putOnlyUsedFonts:true});
  const respuesta = await fetch(fuente);
  if (!respuesta.ok) throw new Error("font");
  const bytes = new Uint8Array(await respuesta.arrayBuffer());
  let bin = "";
  for (let i=0;i<bytes.length;i+=8192) bin += String.fromCharCode(...bytes.subarray(i,i+8192));
  doc.addFileToVFS("DejaVuSans.ttf", btoa(bin));
  doc.addFont("DejaVuSans.ttf","DejaVu","normal");
  doc.setProperties({title:x.title,author:"CoachBase AI"});
  const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
  const verde = "#103C34", tinta = "#18332F", gris = "#49635F";
  const margen = 36;
  let y = 110;
  for (const {title,columns,rows} of secciones) {
    if (y > h-155) { doc.addPage(); y = 110; }
    doc.setFont("helvetica","bold").setTextColor(verde).setFontSize(14).text(title, margen,y);
    if (!rows.length) {
      doc.setFont("DejaVu","normal").setFontSize(10).setTextColor(gris).text(x.empty,margen,y+23);
      y += 55;
      continue;
    }
    autoTable(doc, {
      startY:y+11, margin:{left:margen,right:margen,top:98,bottom:56},
      theme:"plain", rowPageBreak:"avoid",
      head:columns ? [columns] : [], body:rows,
      styles:{font:"DejaVu",fontStyle:"normal",fontSize:columns?.length > 6 ? 8.5 : 10,
        textColor:tinta,cellPadding:7,overflow:"linebreak",valign:"middle"},
      headStyles:{fillColor:verde,textColor:"#FFFFFF",fontStyle:"normal"},
      alternateRowStyles:{fillColor:"#EFF6F3"},
      columnStyles:columns ? {} : {0:{cellWidth:164,textColor:gris}},
    });
    y = doc.lastAutoTable.finalY + 32;
  }
  const total = doc.getNumberOfPages();
  for (let n=1;n<=total;n++) {
    doc.setPage(n);
    doc.setFillColor(verde).rect(0,0,w,78,"F");
    doc.setFont("helvetica","bold").setFontSize(11).setTextColor("#C4F58A").text("COACHBASE AI",margen,26);
    doc.setFontSize(22).setTextColor("#FFFFFF").text(x.title,margen,56);
    doc.setFont("DejaVu","normal").setFontSize(10).text(fecha,w-margen,55,{align:"right"});
    doc.setDrawColor("#D4E4DF").line(margen,h-43,w-margen,h-43);
    doc.setFontSize(9).setTextColor(gris).text("CoachBase AI   /   "+x.private,margen,h-25);
    doc.text(n+" / "+total,w-margen,h-25,{align:"right"});
  }
  const dia = [ahora.getFullYear(),ahora.getMonth()+1,ahora.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
  return new File([doc.output("blob")],"CoachBase-AI-"+dia+".pdf",{type:"application/pdf"});
}

export async function descargarPdf(file) {
  if (ES_NATIVA) return compartirNativo({title:file.name,files:[file]});
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(file);
  enlace.download = file.name;
  document.body.appendChild(enlace);
  try { enlace.click(); }
  finally {
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href),60000);
  }
}
