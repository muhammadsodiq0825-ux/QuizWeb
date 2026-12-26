// ════════════════════════════════════════════════
//  i18n
// ════════════════════════════════════════════════
const I18N = {
  uz:{
    appTitle:"Quiz Dasturi", appSub:"Savollar bazasini yuklang va testni boşlang",
    dropHint:"Faylni bu yerga taşlang yoki bosing", dropSub:".docx formati qöllab-quvvatlanadi",
    fromLabel:"Savol dan:", toLabel:"Savol gaça:", startBtn:"▶ Testni boşlaş",
    sidebarTitle:"Savollar", finish:"Yakunlaş", restart:"🔄 Qaytadan boşlaş",
    stTotal:"Jami savol", stCorrect:"✅ Töğri", stWrong:"❌ Notöğri",
    stSkipped:"⏭ Ötkazildi", stResult:"Natija", closeStats:"Yopiş",
    modalTitle:"🏁 Testni yakunlaş", no:"Yöq", yes:"Ha, yakunlaş",
    modalQ:"ta savolga javob berilmagan. Şunga qaramay yakunlaysizmi?",
    modalOk:"Testni yakunlaysizmi?",
    qLabel:"Savol", loading:"⏳ Fayl öqilmoqda...",
    found:"ta savol topildi", notFound:"❌ Belgilangan savol topilmadi",
    errFile:"❌ Faqat .docx fayl", errRange:"❌ Oraliq notöğri",
    quizOf:"ta savol",
    timerLabel:"Qolgan vaqt", timeUp:"⏰ Vaqt tugadi!",
    orText:"yoki", randomLabel:"Tasodifiy", randomOf:"ta savol", randomBtn:"Random boşlaş",
    errRandom:"❌ Fayl yuklanmagan yoki savol yetarli emas",
    savedTitle:"Saqlangan fayllar (bu qurilmada)", savedPick:"— Faylni tanlang —",
    savedDelete:"Tanlangan faylni xotiradan öçirişh",
    delConfirm:"Bu fayl xotiradan öçirilsinmi?",
    skippedNote:"ta savolda töğri javob belgilanmagan, ötkazib yuborildi",
    gapNote:"Faylda şu raqamli savollar yöq",
    noDoc:"❌ Bu fayl Word (.docx) hujjatiga öxşamaydi",
    tipAvatar:"Bu yerda sizning Hemisdagi rasmingiz turadi",
    tipBrand:"Bu yerda sizning yönaliş va guruhingiz raqami hamda Ism Familiyangiz turadi"
  },
  ru:{
    appTitle:"Тест программа", appSub:"Загрузите базу вопросов и начните тест",
    dropHint:"Перетащите файл или нажмите здесь", dropSub:"Поддерживается формат .docx",
    fromLabel:"С вопроса:", toLabel:"По вопрос:", startBtn:"▶ Начать тест",
    sidebarTitle:"Вопросы", finish:"Завершить", restart:"🔄 Начать заново",
    stTotal:"Всего вопросов", stCorrect:"✅ Правильно", stWrong:"❌ Неправильно",
    stSkipped:"⏭ Пропущено", stResult:"Результат", closeStats:"Закрыть",
    modalTitle:"🏁 Завершить тест", no:"Нет", yes:"Да, завершить",
    modalQ:"вопросов без ответа. Всё равно завершить?",
    modalOk:"Завершить тест?",
    qLabel:"Вопрос", loading:"⏳ Читаем файл...",
    found:"вопросов найдено", notFound:"❌ Вопросы не найдены",
    errFile:"❌ Только .docx файл", errRange:"❌ Неверный диапазон",
    quizOf:"вопросов",
    timerLabel:"Осталось времени", timeUp:"⏰ Время вышло!",
    orText:"или", randomLabel:"Случайных", randomOf:"вопросов", randomBtn:"Начать случайно",
    errRandom:"❌ Файл не загружен или недостаточно вопросов",
    savedTitle:"Сохранённые файлы (на этом устройстве)", savedPick:"— Выберите файл —",
    savedDelete:"Удалить выбранный файл из памяти",
    delConfirm:"Удалить этот файл из памяти?",
    skippedNote:"вопросов без отмеченного правильного ответа пропущено",
    gapNote:"В файле нет вопросов с номерами",
    noDoc:"❌ Это не похоже на документ Word (.docx)"
  },
  en:{
    appTitle:"Quiz App", appSub:"Upload your question base and start the test",
    dropHint:"Drop file here or click to browse", dropSub:".docx format supported",
    fromLabel:"From question:", toLabel:"To question:", startBtn:"▶ Start Quiz",
    sidebarTitle:"Questions", finish:"Finish", restart:"🔄 Restart",
    stTotal:"Total questions", stCorrect:"✅ Correct", stWrong:"❌ Wrong",
    stSkipped:"⏭ Skipped", stResult:"Result", closeStats:"Close",
    modalTitle:"🏁 Finish Quiz", no:"No", yes:"Yes, finish",
    modalQ:"questions unanswered. Finish anyway?",
    modalOk:"Finish the quiz?",
    qLabel:"Question", loading:"⏳ Reading file...",
    found:"questions found", notFound:"❌ No marked questions found",
    errFile:"❌ Only .docx files", errRange:"❌ Invalid range",
    quizOf:"questions",
    timerLabel:"Time remaining", timeUp:"⏰ Time's up!",
    orText:"or", randomLabel:"Random", randomOf:"questions", randomBtn:"Start random",
    errRandom:"❌ File not loaded or not enough questions",
    savedTitle:"Saved files (on this device)", savedPick:"— Choose a file —",
    savedDelete:"Remove the selected file from storage",
    delConfirm:"Remove this file from storage?",
    skippedNote:"questions had no marked correct answer and were skipped",
    gapNote:"No questions with these numbers in the file",
    noDoc:"❌ This does not look like a Word (.docx) document"
  }
};

let lang = 'uz';
function t(k){ return (I18N[lang]||I18N.uz)[k] || k }

function setLang(l){
  lang = l;
  // Update all lang buttons using data-lang attribute
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-lang') === l);
  });
  applyI18n();
}
function applyI18n(){
  // Apply to ALL elements with data-i, regardless of tag
  document.querySelectorAll('[data-i]').forEach(el => {
    const k = el.getAttribute('data-i');
    const val = t(k);
    // For startBtn keep the ▶ prefix
    if(el.id === 'startBtn') { el.textContent = val; return; }
    el.textContent = val;
  });
  document.title = t('appTitle');
  const _sd=document.getElementById('savedDel'); if(_sd) _sd.title=t('savedDelete');
}

