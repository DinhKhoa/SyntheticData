import numpy as np
import pandas as pd
import torch
from sklearn.mixture import BayesianGaussianMixture


class DataTransformer(object):

    def __init__(self, train_data=pd.DataFrame, categorical_list=[], mixed_dict={}, general_list=[], non_categorical_list=[], n_clusters=10, max_iter=100, n_init=1):

        self.train_data = train_data
        self.categorical_columns = categorical_list
        self.mixed_columns = mixed_dict
        self.general_columns = general_list
        self.non_categorical_columns = non_categorical_list
        self.n_clusters = n_clusters
        self.max_iter = max_iter
        self.n_init = n_init
        self.output_info = []
        self.output_dim = 0
        self.components = []
        self.filter_column = []

    def fit(self):

        data = self.train_data.values
        self.output_info = []
        for i in range(data.shape[1]):
            column_data = data[:, i]

            if i in self.categorical_columns:
                n_categories = int(np.max(column_data) + 1)
                self.output_info.append((n_categories, 'softmax'))
                self.output_dim += n_categories
                self.components.append(None)

            elif i in self.mixed_columns.keys():
                gm = BayesianGaussianMixture(
                    n_components=self.n_clusters,
                    weight_concentration_prior_type='dirichlet_process',
                    weight_concentration_prior=1e-3,
                    max_iter=self.max_iter,
                    n_init=self.n_init,
                    random_state=42)
                
                column_data_res = column_data.reshape(-1, 1)
                valid_indices = []
                for idx, val in enumerate(column_data):
                    if val not in self.mixed_columns[i]:
                        valid_indices.append(idx)
                
                gm.fit(column_data_res[valid_indices])
                self.components.append(gm)
                
                weights = gm.weights_
                relevant_components = np.sum(weights > 1e-3)
                
                n_categories = len(self.mixed_columns[i]) + relevant_components
                self.output_info.append((1, 'tanh', 'yes_m', i))
                self.output_info.append((n_categories, 'softmax'))
                self.output_dim += 1 + n_categories

            elif i in self.general_columns:
                gm = BayesianGaussianMixture(
                    n_components=self.n_clusters,
                    weight_concentration_prior_type='dirichlet_process',
                    weight_concentration_prior=1e-3,
                    max_iter=self.max_iter,
                    n_init=self.n_init,
                    random_state=42)
                
                column_data_res = column_data.reshape(-1, 1)
                gm.fit(column_data_res)
                self.components.append(gm)
                
                weights = gm.weights_
                relevant_components = np.sum(weights > 1e-3)
                
                self.output_info.append((1, 'tanh', 'yes_g'))
                self.output_info.append((relevant_components, 'softmax'))
                self.output_dim += 1 + relevant_components

            else:
                gm = BayesianGaussianMixture(
                    n_components=self.n_clusters,
                    weight_concentration_prior_type='dirichlet_process',
                    weight_concentration_prior=1e-3,
                    max_iter=self.max_iter,
                    n_init=self.n_init,
                    random_state=42)
                
                column_data_res = column_data.reshape(-1, 1)
                gm.fit(column_data_res)
                self.components.append(gm)
                
                weights = gm.weights_
                relevant_components = np.sum(weights > 1e-3)
                
                self.output_info.append((1, 'tanh', 'no'))
                self.output_info.append((relevant_components, 'softmax'))
                self.output_dim += 1 + relevant_components

    def transform(self, data):
        values = []
        for i in range(data.shape[1]):
            column_data = data[:, i]
            if i in self.categorical_columns:
                n_categories = self.output_info[len(self.components) - (data.shape[1] - i)][0]
                opt = np.zeros((len(data), n_categories))
                opt[np.arange(len(data)), column_data.astype(int)] = 1
                values.append(opt)

            elif i in self.mixed_columns.keys():
                gm = self.components[i]
                column_data_res = column_data.reshape(-1, 1)
                
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                normalized_values = (column_data_res - means) / (4 * stds)
                normalized_values = normalized_values[:, relevant_components]
                
                component_probs = gm.predict_proba(column_data_res)[:, relevant_components]
                
                selected_component = np.zeros(len(data), dtype='int')
                for j in range(len(data)):
                    selected_component[j] = np.random.choice(np.arange(len(relevant_components)), p=component_probs[j]/np.sum(component_probs[j]))
                
                v = np.zeros((len(data), 1))
                for j in range(len(data)):
                    v[j] = normalized_values[j, selected_component[j]]
                
                v = np.clip(v, -0.99, 0.99)
                
                n_mixed = len(self.mixed_columns[i])
                opt = np.zeros((len(data), n_mixed + len(relevant_components)))
                
                for j in range(len(data)):
                    if column_data[j] in self.mixed_columns[i]:
                        v[j] = 0
                        opt[j, self.mixed_columns[i].index(column_data[j])] = 1
                    else:
                        opt[j, n_mixed + selected_component[j]] = 1
                values.append(v)
                values.append(opt)

            elif i in self.general_columns:
                gm = self.components[i]
                column_data_res = column_data.reshape(-1, 1)
                
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                normalized_values = (column_data_res - means) / (4 * stds)
                normalized_values = normalized_values[:, relevant_components]
                
                component_probs = gm.predict_proba(column_data_res)[:, relevant_components]
                
                selected_component = np.zeros(len(data), dtype='int')
                for j in range(len(data)):
                    selected_component[j] = np.random.choice(np.arange(len(relevant_components)), p=component_probs[j]/np.sum(component_probs[j]))
                
                v = np.zeros((len(data), 1))
                for j in range(len(data)):
                    v[j] = normalized_values[j, selected_component[j]]
                
                v = np.clip(v, -0.99, 0.99)
                
                opt = np.zeros((len(data), len(relevant_components)))
                opt[np.arange(len(data)), selected_component] = 1
                values.append(v)
                values.append(opt)

            else:
                gm = self.components[i]
                column_data_res = column_data.reshape(-1, 1)
                
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                normalized_values = (column_data_res - means) / (4 * stds)
                normalized_values = normalized_values[:, relevant_components]
                
                component_probs = gm.predict_proba(column_data_res)[:, relevant_components]
                
                selected_component = np.zeros(len(data), dtype='int')
                for j in range(len(data)):
                    selected_component[j] = np.random.choice(np.arange(len(relevant_components)), p=component_probs[j]/np.sum(component_probs[j]))
                
                v = np.zeros((len(data), 1))
                for j in range(len(data)):
                    v[j] = normalized_values[j, selected_component[j]]
                
                v = np.clip(v, -0.99, 0.99)
                
                opt = np.zeros((len(data), len(relevant_components)))
                opt[np.arange(len(data)), selected_component] = 1
                values.append(v)
                values.append(opt)

        return np.concatenate(values, axis=1)

    def inverse_transform(self, data):
        st = 0
        recovered_column_data_list = []
        column_indices = []
        for i in range(len(self.components)):
            if i in self.categorical_columns:
                n_categories = self.output_info[len(recovered_column_data_list) + len(column_indices)][0]
                column_data = np.argmax(data[:, st:st + n_categories], axis=1)
                recovered_column_data_list.append(column_data)
                st += n_categories

            elif i in self.mixed_columns.keys():
                v = data[:, st]
                n_mixed = len(self.mixed_columns[i])
                n_categories = self.output_info[len(recovered_column_data_list) + len(column_indices) + 1][0]
                opt = data[:, st + 1:st + 1 + n_categories]
                st += 1 + n_categories
                
                gm = self.components[i]
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                selected_component = np.argmax(opt[:, n_mixed:], axis=1)
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                
                recovered_column_data = np.zeros(len(data))
                for j in range(len(data)):
                    mixed_found = False
                    for k in range(n_mixed):
                        if np.argmax(opt[j, :n_mixed]) == k and opt[j, k] > 0.5:
                            recovered_column_data[j] = self.mixed_columns[i][k]
                            mixed_found = True
                            break
                    if not mixed_found:
                        recovered_column_data[j] = v[j] * 4 * stds[0, relevant_components[selected_component[j]]] + means[0, relevant_components[selected_component[j]]]
                recovered_column_data_list.append(recovered_column_data)
                column_indices.append(i)

            elif i in self.general_columns:
                v = data[:, st]
                n_categories = self.output_info[len(recovered_column_data_list) + len(column_indices) + 1][0]
                opt = data[:, st + 1:st + 1 + n_categories]
                st += 1 + n_categories
                
                gm = self.components[i]
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                selected_component = np.argmax(opt, axis=1)
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                
                recovered_column_data = v * 4 * stds[0, relevant_components[selected_component]] + means[0, relevant_components[selected_component]]
                recovered_column_data_list.append(recovered_column_data)
                column_indices.append(i)

            else:
                v = data[:, st]
                n_categories = self.output_info[len(recovered_column_data_list) + len(column_indices) + 1][0]
                opt = data[:, st + 1:st + 1 + n_categories]
                st += 1 + n_categories
                
                gm = self.components[i]
                weights = gm.weights_
                relevant_components = np.nonzero(weights > 1e-3)[0]
                
                selected_component = np.argmax(opt, axis=1)
                
                means = gm.means_.reshape(1, self.n_clusters)
                stds = np.sqrt(gm.covariances_).reshape(1, self.n_clusters)
                
                recovered_column_data = v * 4 * stds[0, relevant_components[selected_component]] + means[0, relevant_components[selected_component]]
                recovered_column_data_list.append(recovered_column_data)
                column_indices.append(i)

        recovered_data = np.column_stack(recovered_column_data_list)
        return recovered_data, 0


class ImageTransformer(object):

    def __init__(self, side):
        self.side = side

    def transform(self, data):
        if torch.is_tensor(data):
            if data.shape[1] < self.side * self.side:
                padding = torch.zeros((data.shape[0], self.side * self.side - data.shape[1]), device=data.device)
                data = torch.cat([data, padding], dim=1)
            return data.view(-1, 1, self.side, self.side)
        else:
            if data.shape[1] < self.side * self.side:
                padding = np.zeros((data.shape[0], self.side * self.side - data.shape[1]))
                data = np.concatenate([data, padding], axis=1)
            return data.reshape(-1, 1, self.side, self.side)

    def inverse_transform(self, data):
        if torch.is_tensor(data):
            return data.view(-1, self.side * self.side)
        else:
            return data.reshape(-1, self.side * self.side)
