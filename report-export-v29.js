'use strict';
/* Preserve original V2.7 five-section report and supply reliable DOCX/PDF exports.
   No external package download and no mutation of saved flight records. */
(function(root){
 const $=id=>document.getElementById(id);
 const base=root.SagsReportV19;
 if(!base)return;
 function filenameFor(date,format){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!['docx','pdf'].includes(format))throw Error('Ngày khai thác hoặc định dạng file không hợp lệ.');
   return 'DỰ BÁO KHAI THÁC NGÀY '+date.split('-').reverse().join('.')+'.'+format;
 }
 async function exportMain(format){
   if(!['ADMIN','DH'].includes(unit)){alert('Chỉ ĐH/ADMIN được xuất báo cáo.');return;}
   const buttons=[...document.querySelectorAll(format==='docx'?'[data-v19-export]':'[data-main-pdf]')];
   const status=$('v19ExportMessage');
   buttons.forEach(b=>{b.disabled=true;b.dataset.originalText=b.textContent;b.textContent='ĐANG XUẤT '+format.toUpperCase()+'…'});
   try{
     if(!root.SagsOfficeExportV29)throw Error('Chưa nạp thư viện xuất file nội bộ.');
     const date=$('day')?.value||'UNKNOWN';
     let node=$('v19ReportPreview')?.querySelector('.v19-report-sheet');
     // Export the actual displayed snapshot; refresh only if no valid preview for this date.
     if(!node||node.dataset.reportDate!==date){
       await base.preview();
       node=$('v19ReportPreview')?.querySelector('.v19-report-sheet');
     }
     if(!node||node.dataset.reportDate!==date)throw Error('Chưa có bản xem trước cho ngày đã chọn.');
     const filename=filenameFor(node.dataset.reportDate,format);
     if(base.archiveLatest){try{await base.archiveLatest();}catch(err){if(status)status.textContent='Chưa lưu lịch sử: '+err.message;}}
     const hidePendingWarnings=format==='pdf'&&$('v315PdfHidePending')?.checked===true;
     const result=await root.SagsOfficeExportV29.exportElement(
       node,format,filename,{hidePendingWarnings});
     if(status)status.textContent='Đã tạo '+filename+' ('+Math.round(result.bytes/1024)+' KB).';
   }catch(err){
     if(status)status.textContent='CHƯA XUẤT ĐƯỢC: '+err.message;
     alert('Không thể xuất báo cáo '+format.toUpperCase()+': '+err.message);
   }finally{
     buttons.forEach(b=>{b.disabled=false;b.textContent=b.dataset.originalText||'XUẤT BÁO CÁO';delete b.dataset.originalText;});
   }
 }
 const word=()=>exportMain('docx'),pdf=()=>exportMain('pdf');
 base.exportOne=word;base.exportPdf=pdf;
 document.querySelectorAll('[data-v19-export]').forEach(b=>b.onclick=word);
 document.querySelectorAll('[data-main-pdf]').forEach(b=>b.onclick=pdf);
 root.SagsMainReportV29={exportWord:word,exportPdf:pdf,filenameFor};
})(window);