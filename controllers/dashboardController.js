exports.getIndex = (req, res) => {
  res.render('dashboard/index', {
    title: 'Dashboard',
    stats: {
      conversations: 0,
      contacts: 0,
      campaigns: 0,
      templates: 0
    }
  });
};
