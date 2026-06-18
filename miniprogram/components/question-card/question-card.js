Component({
  properties: {
    question: { type: Object, value: null },
    showAnswer: { type: Boolean, value: false },
    selected: { type: String, value: '' },
    index: { type: Number, value: 1 }
  },
  methods: {
    handleSelect(e) {
      if (this.data.showAnswer) return;
      const key = e.currentTarget.dataset.key;
      let newSelected;
      if (this.data.question.type === 'multi') {
        let arr = this.data.selected ? this.data.selected.split(',') : [];
        if (arr.includes(String(key))) arr = arr.filter(k => k !== String(key));
        else arr.push(String(key));
        newSelected = arr.join(',');
      } else if (this.data.question.type === 'judge') {
        newSelected = key;
      } else {
        newSelected = String(key);
      }
      this.triggerEvent('select', newSelected);
    },
    isSelected(key) {
      if (this.data.question.type === 'multi') {
        return (this.data.selected || '').split(',').includes(String(key));
      }
      return String(this.data.selected) === String(key);
    },
    isCorrect(key) {
      const ans = this.data.question.answer;
      if (this.data.question.type === 'multi') {
        return Array.isArray(ans) && ans.includes(key);
      }
      if (this.data.question.type === 'judge') {
        return String(key) === String(ans);
      }
      return key === ans;
    }
  }
});
