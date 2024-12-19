import Utility from '../utils/util.js';

export class Analysis {
    constructor() {
        this.utils = new Utility();
    }

    processAnalysis({ searches, filters }) {
        const preferredFilter = this.processPreferredFilter(filters);
        const preferredSearch = this.processPreferredSearch(searches);

        return { preferredSearch, preferredFilter };
    }

    processPreferredFilter(filters) {
        if (this.utils.isEmpty(filters)) return {};

        // process filter results
        const filterOptions = { conditions: {} };

        filters.forEach((filter) => {
            const filterObj = JSON.parse(filter);

            if (filterObj.item.conditions) {
                const conditions = filterObj.item.conditions;

                Object.keys(conditions).forEach((field) => {
                    const value = JSON.stringify(conditions[field]);

                    if (!(field in filterOptions.conditions)) {
                        filterOptions.conditions[field] = {};
                    }

                    if (value in filterOptions.conditions[field]) {
                        filterOptions.conditions[field][value]++;
                    } else {
                        filterOptions.conditions[field][value] = 1;
                    }
                });
            } else {
                const filterItem = filterObj.item;
                Object.keys(filterItem).forEach((field) => {
                    const value = JSON.stringify(filterItem[field]);

                    if (!(field in filterOptions)) {
                        filterOptions[field] = {};
                    }

                    if (value in filterOptions[field]) {
                        filterOptions[field][value]++;
                    } else {
                        filterOptions[field][value] = 1;
                    }
                });
            }
        });

        let mostRepeatedOptions = { conditions: {} };

        for (const fields in filterOptions) {
            if (fields === 'conditions' && !!filterOptions.conditions) {
                const filterConditions = filterOptions.conditions;
                Object.keys(filterConditions).forEach((field) => {
                    let mostRepeatedOption = { option: '', count: 0 };
                    const options = filterConditions[field];

                    Object.keys(options).forEach((option) => {
                        if (options[option] > mostRepeatedOption.count) {
                            mostRepeatedOption = { option, count: options[option] };
                        }
                    });

                    mostRepeatedOptions.conditions[field] = mostRepeatedOption;
                });
                delete filterOptions.conditions;
            } else {
                Object.keys(filterOptions).forEach((field) => {
                    let mostRepeatedOption = { option: '', count: 0 };
                    const options = filterOptions[field];

                    Object.keys(options).forEach((option) => {
                        if (options[option] > mostRepeatedOption.count) {
                            mostRepeatedOption = { option, count: options[option] };
                        }
                    });

                    mostRepeatedOptions[field] = mostRepeatedOption;
                });
            }
        }

        // restructuring the filter
        const preferredFilter = { conditions: {} };
        for (const fields in mostRepeatedOptions) {
            if (fields === 'conditions' && !!mostRepeatedOptions.conditions) {
                const mostRepeatedContitions = mostRepeatedOptions.conditions;
                Object.keys(mostRepeatedContitions).forEach((option) => {
                    const filterOptions = JSON.parse(mostRepeatedContitions[option]?.option);
                    preferredFilter.conditions[option] = filterOptions;
                });
                delete mostRepeatedOptions.conditions;
            } else {
                Object.keys(mostRepeatedOptions).forEach((option) => {
                    const filterOptions = JSON.parse(mostRepeatedOptions[option]?.option);
                    preferredFilter[option] = filterOptions;
                });
            }
        }

        // make sure conditino object has a value
        if (this.utils.isEmpty(preferredFilter.conditions)) {
            delete preferredFilter.conditions;
        }

        return preferredFilter;
    }

    processPreferredSearch(searches) {
        if (this.utils.isEmpty(searches)) return '';

        // process search results
        const searchCounts = {};
        searches.forEach((item) => {
            const search = JSON.parse(item);
            if (search.item in searchCounts) {
                searchCounts[search.item]++;
            } else {
                searchCounts[search.item] = 1;
            }
        });

        const preferredSearch = Object.keys(searchCounts).reduce((acc, search) =>
            searchCounts[acc] > searchCounts[search] ? acc : search
        );
        return preferredSearch;
    }
}
